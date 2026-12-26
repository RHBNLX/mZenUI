import { extension_settings } from "../../../extensions.js";
import { saveSettingsDebounced } from "../../../../script.js";

const EXT_KEY = "mobile_zen_ui";

const THEMES = [
    { id: "obsidian", name: "Obsidian", bg: "#000000", surface: "#0e0e11", accent: "#60a5fa" },
    { id: "graphite", name: "Graphite", bg: "#121214", surface: "#1a1a1f", accent: "#d4d4d8" },
    { id: "paper", name: "Warm Paper", bg: "#f6f2ea", surface: "#fdfbf7", accent: "#b4533c" },
    { id: "snow", name: "Snow", bg: "#f4f5f7", surface: "#ffffff", accent: "#4f46e5" },
    { id: "sage", name: "Sage Mist", bg: "#101513", surface: "#171f1b", accent: "#76c7a0" },
    { id: "indigo", name: "Indigo", bg: "#0d101b", surface: "#141928", accent: "#818cf8" },
    { id: "sepia", name: "Sepia", bg: "#efe5cf", surface: "#f7efe0", accent: "#8c5a2b" },
    { id: "rose", name: "Rose", bg: "#161115", surface: "#20181f", accent: "#e49eb0" },
    { id: "st-default", name: "ST Theme", bg: "linear-gradient(135deg,#27272a,#52525b)", surface: "#27272a", accent: "#a1a1aa" },
];

const DEFAULT_SETTINGS = {
    enabled: true,
    forceMobile: false,
    breakpoint: 900,
    theme: "obsidian",
    useCustomAccent: false,
    customAccent: "#60a5fa",
    bgMode: "solid",
    bgDim: 65,
    bgBlur: 6,
    mesStyle: "bubbles",
    userAlign: "right",
    composerStyle: "floating",
    topbarMode: "slim",
    bottomDock: false,
    sheetDrawers: true,
    zenFab: true,
    avatars: "char",
    avatarShape: "circle",
    avatarSize: 36,
    showNames: true,
    showTimestamps: false,
    showOptions: true,
    showWand: true,
    showExtraSend: false,
    actionsMode: "tap",
    swipesMode: "pill",
    reasoningMode: "pill",
    qrMode: "scroll",
    fontFamily: "system",
    fontSize: 15,
    lineHeight: 1.55,
    mesGap: 10,
    chatPad: 12,
    radius: 16,
};

let settings = { ...DEFAULT_SETTINGS };
let zenMode = false;

function normalizeSettings(source) {
    const normalized = { ...DEFAULT_SETTINGS };
    if (!source || typeof source !== "object" || Array.isArray(source)) {
        return normalized;
    }

    for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
        const value = source[key];
        if (typeof value !== typeof fallback) continue;
        if (typeof value === "number" && !Number.isFinite(value)) continue;
        normalized[key] = value;
    }

    // Keep values that become CSS selectors or data attributes within supported options.
    const choices = {
        theme: THEMES.map((theme) => theme.id),
        bgMode: ["solid", "wallpaper", "st"],
        mesStyle: ["bubbles", "cards", "flat", "compact"],
        userAlign: ["right", "left"],
        composerStyle: ["floating", "docked", "compact"],
        topbarMode: ["slim", "pill", "autohide", "hidden"],
        avatars: ["char", "both", "none"],
        avatarShape: ["circle", "rounded", "square"],
        actionsMode: ["tap", "compact", "always", "hidden"],
        swipesMode: ["pill", "classic", "hidden"],
        reasoningMode: ["pill", "card", "hidden"],
        qrMode: ["scroll", "show", "hidden"],
        fontFamily: ["system", "serif", "mono", "default"],
    };
    for (const [key, allowed] of Object.entries(choices)) {
        if (!allowed.includes(normalized[key])) normalized[key] = DEFAULT_SETTINGS[key];
    }

    const ranges = {
        breakpoint: [480, 1600],
        bgDim: [0, 95],
        bgBlur: [0, 24],
        avatarSize: [24, 56],
        fontSize: [12, 20],
        lineHeight: [1.25, 1.95],
        mesGap: [2, 28],
        chatPad: [4, 24],
        radius: [0, 28],
    };
    for (const [key, [min, max]] of Object.entries(ranges)) {
        normalized[key] = Math.min(max, Math.max(min, Number(normalized[key])));
    }

    if (!/^#[0-9a-fA-F]{6}$/.test(normalized.customAccent)) {
        normalized.customAccent = DEFAULT_SETTINGS.customAccent;
    }
    return normalized;
}

function loadSettings() {
    settings = normalizeSettings(extension_settings[EXT_KEY]);
    extension_settings[EXT_KEY] = settings;
}

function persistSettings() {
    extension_settings[EXT_KEY] = settings;
    saveSettingsDebounced();
}

function isMobileViewport() {
    return window.innerWidth <= Number(settings.breakpoint || 900);
}

function hexToRgb(hex) {
    const clean = hex.replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 96, g: 165, b: 250 };
    return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16),
    };
}

function getContrastText(hex) {
    const { r, g, b } = hexToRgb(hex);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? "#111111" : "#ffffff";
}

function applyCustomAccent(active) {
    const root = document.body.style;
    if (active && settings.useCustomAccent && settings.customAccent) {
        const { r, g, b } = hexToRgb(settings.customAccent);
        root.setProperty("--mzu-accent", settings.customAccent);
        root.setProperty("--mzu-accent-text", getContrastText(settings.customAccent));
        root.setProperty("--mzu-accent-soft", `rgba(${r}, ${g}, ${b}, 0.16)`);
        root.setProperty("--mzu-quote", settings.customAccent);
    } else {
        root.removeProperty("--mzu-accent");
        root.removeProperty("--mzu-accent-text");
        root.removeProperty("--mzu-accent-soft");
        root.removeProperty("--mzu-quote");
    }
}

function applyState() {
    const body = document.body;
    const active = Boolean(settings.enabled && (settings.forceMobile || isMobileViewport()));

    body.classList.toggle("mzu-active", active);
    body.classList.toggle("mzu-zen", active && zenMode);

    if (!active) {
        applyCustomAccent(false);
        return;
    }

    body.dataset.mzuTheme = settings.theme;
    body.dataset.mzuBg = settings.bgMode;
    body.dataset.mzuMesStyle = settings.mesStyle;
    body.dataset.mzuUserAlign = settings.userAlign;
    body.dataset.mzuComposer = settings.composerStyle;
    body.dataset.mzuTopbar = settings.topbarMode;
    body.dataset.mzuDock = String(settings.bottomDock);
    body.dataset.mzuSheets = String(settings.sheetDrawers);
    body.dataset.mzuZenFab = String(settings.zenFab);
    body.dataset.mzuAvatars = settings.avatars;
    body.dataset.mzuAvatarShape = settings.avatarShape;
    body.dataset.mzuNames = String(settings.showNames);
    body.dataset.mzuTimestamps = String(settings.showTimestamps);
    body.dataset.mzuOptions = String(settings.showOptions);
    body.dataset.mzuWand = String(settings.showWand);
    body.dataset.mzuExtraSend = String(settings.showExtraSend);
    body.dataset.mzuActions = settings.actionsMode;
    body.dataset.mzuSwipes = settings.swipesMode;
    body.dataset.mzuReasoning = settings.reasoningMode;
    body.dataset.mzuQr = settings.qrMode;
    body.dataset.mzuFont = settings.fontFamily;

    const s = body.style;
    s.setProperty("--mzu-font-size", `${settings.fontSize}px`);
    s.setProperty("--mzu-line-height", `${settings.lineHeight}`);
    s.setProperty("--mzu-mes-gap", `${settings.mesGap}px`);
    s.setProperty("--mzu-chat-pad", `${settings.chatPad}px`);
    s.setProperty("--mzu-radius", `${settings.radius}px`);
    s.setProperty("--mzu-avatar-size", `${settings.avatarSize}px`);
    s.setProperty("--mzu-bg-dim", `${Number(settings.bgDim) / 100}`);
    s.setProperty("--mzu-bg-blur", `${settings.bgBlur}px`);

    applyCustomAccent(true);
    syncQuickSheet();
}

function updateValueLabels() {
    const map = {
        mzu_bg_dim: `${settings.bgDim}%`,
        mzu_bg_blur: `${settings.bgBlur}px`,
        mzu_avatar_size: `${settings.avatarSize}px`,
        mzu_font_size: `${settings.fontSize}px`,
        mzu_line_height: `${Number(settings.lineHeight).toFixed(2)}`,
        mzu_mes_gap: `${settings.mesGap}px`,
        mzu_chat_pad: `${settings.chatPad}px`,
        mzu_radius: `${settings.radius}px`,
    };
    Object.entries(map).forEach(([key, text]) => {
        const el = document.querySelector(`[data-mzu-val="${key}"]`);
        if (el) el.textContent = text;
    });
}

function renderThemeGrid() {
    const grid = document.getElementById("mzu_theme_grid");
    if (!grid) return;
    grid.innerHTML = "";

    THEMES.forEach((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mzu-theme-swatch${settings.theme === t.id ? " is-active" : ""}`;
        btn.dataset.themeId = t.id;

        const preview = document.createElement("div");
        preview.className = "mzu-swatch-preview";
        preview.style.background = t.bg;

        const dot = document.createElement("span");
        dot.className = "mzu-swatch-dot";
        dot.style.background = t.accent;
        preview.appendChild(dot);

        const label = document.createElement("span");
        label.className = "mzu-swatch-name";
        label.textContent = t.name;

        btn.append(preview, label);
        btn.addEventListener("click", () => {
            settings.theme = t.id;
            persistSettings();
            renderThemeGrid();
            applyState();
        });
        grid.appendChild(btn);
    });
}

function syncControls() {
    const assign = (id, value, isCheck = false) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (isCheck) el.checked = Boolean(value);
        else el.value = value;
    };

    assign("mzu_enabled", settings.enabled, true);
    assign("mzu_force_mobile", settings.forceMobile, true);
    assign("mzu_breakpoint", settings.breakpoint);
    assign("mzu_use_custom_accent", settings.useCustomAccent, true);
    assign("mzu_custom_accent", settings.customAccent);
    assign("mzu_bg_mode", settings.bgMode);
    assign("mzu_bg_dim", settings.bgDim);
    assign("mzu_bg_blur", settings.bgBlur);
    assign("mzu_mes_style", settings.mesStyle);
    assign("mzu_user_align", settings.userAlign);
    assign("mzu_composer_style", settings.composerStyle);
    assign("mzu_topbar_mode", settings.topbarMode);
    assign("mzu_bottom_dock", settings.bottomDock, true);
    assign("mzu_sheet_drawers", settings.sheetDrawers, true);
    assign("mzu_zen_fab", settings.zenFab, true);
    assign("mzu_avatars", settings.avatars);
    assign("mzu_avatar_shape", settings.avatarShape);
    assign("mzu_avatar_size", settings.avatarSize);
    assign("mzu_show_names", settings.showNames, true);
    assign("mzu_show_timestamps", settings.showTimestamps, true);
    assign("mzu_show_options", settings.showOptions, true);
    assign("mzu_show_wand", settings.showWand, true);
    assign("mzu_show_extra_send", settings.showExtraSend, true);
    assign("mzu_actions_mode", settings.actionsMode);
    assign("mzu_swipes_mode", settings.swipesMode);
    assign("mzu_reasoning_mode", settings.reasoningMode);
    assign("mzu_qr_mode", settings.qrMode);
    assign("mzu_font_family", settings.fontFamily);
    assign("mzu_font_size", settings.fontSize);
    assign("mzu_line_height", settings.lineHeight);
    assign("mzu_mes_gap", settings.mesGap);
    assign("mzu_chat_pad", settings.chatPad);
    assign("mzu_radius", settings.radius);

    renderThemeGrid();
    updateValueLabels();
}

function bindSettingsEvents() {
    const root = document.getElementById("mzu_settings");
    if (!root) return;

    // Tabs
    root.querySelectorAll(".mzu-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.mzuTab;
            root.querySelectorAll(".mzu-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
            root.querySelectorAll(".mzu-tab-page").forEach((p) => p.classList.toggle("is-active", p.dataset.mzuPage === target));
        });
    });

    const bind = (id, key, type = "value") => {
        const el = document.getElementById(id);
        if (!el) return;
        const ev = type === "range" || type === "color" ? "input" : "change";
        el.addEventListener(ev, () => {
            if (type === "checkbox") settings[key] = el.checked;
            else if (type === "number" || type === "range") settings[key] = Number(el.value);
            else settings[key] = el.value;
            persistSettings();
            updateValueLabels();
            applyState();
        });
    };

    bind("mzu_enabled", "enabled", "checkbox");
    bind("mzu_force_mobile", "forceMobile", "checkbox");
    bind("mzu_breakpoint", "breakpoint", "number");
    bind("mzu_use_custom_accent", "useCustomAccent", "checkbox");
    bind("mzu_custom_accent", "customAccent", "color");
    bind("mzu_bg_mode", "bgMode");
    bind("mzu_bg_dim", "bgDim", "range");
    bind("mzu_bg_blur", "bgBlur", "range");
    bind("mzu_mes_style", "mesStyle");
    bind("mzu_user_align", "userAlign");
    bind("mzu_composer_style", "composerStyle");
    bind("mzu_topbar_mode", "topbarMode");
    bind("mzu_bottom_dock", "bottomDock", "checkbox");
    bind("mzu_sheet_drawers", "sheetDrawers", "checkbox");
    bind("mzu_zen_fab", "zenFab", "checkbox");
    bind("mzu_avatars", "avatars");
    bind("mzu_avatar_shape", "avatarShape");
    bind("mzu_avatar_size", "avatarSize", "range");
    bind("mzu_show_names", "showNames", "checkbox");
    bind("mzu_show_timestamps", "showTimestamps", "checkbox");
    bind("mzu_show_options", "showOptions", "checkbox");
    bind("mzu_show_wand", "showWand", "checkbox");
    bind("mzu_show_extra_send", "showExtraSend", "checkbox");
    bind("mzu_actions_mode", "actionsMode");
    bind("mzu_swipes_mode", "swipesMode");
    bind("mzu_reasoning_mode", "reasoningMode");
    bind("mzu_qr_mode", "qrMode");
    bind("mzu_font_family", "fontFamily");
    bind("mzu_font_size", "fontSize", "range");
    bind("mzu_line_height", "lineHeight", "range");
    bind("mzu_mes_gap", "mesGap", "range");
    bind("mzu_chat_pad", "chatPad", "range");
    bind("mzu_radius", "radius", "range");

    document.getElementById("mzu_reset_accent")?.addEventListener("click", () => {
        settings.useCustomAccent = false;
        settings.customAccent = DEFAULT_SETTINGS.customAccent;
        persistSettings();
        syncControls();
        applyState();
    });

    document.getElementById("mzu_open_quick")?.addEventListener("click", openQuickSheet);

    document.getElementById("mzu_export")?.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "mobile-zen-ui-config.json";
        a.click();
        URL.revokeObjectURL(url);
        window.toastr?.success("Exported Mobile Zen UI settings");
    });

    const importInput = document.getElementById("mzu_import_file");
    document.getElementById("mzu_import")?.addEventListener("click", () => importInput?.click());
    importInput?.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const parsed = JSON.parse(await file.text());
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                throw new Error("Configuration must be a JSON object");
            }
            settings = normalizeSettings(parsed);
            persistSettings();
            syncControls();
            applyState();
            window.toastr?.success("Imported Mobile Zen UI settings");
        } catch {
            window.toastr?.error("Invalid JSON configuration file");
        }
        importInput.value = "";
    });

    document.getElementById("mzu_reset")?.addEventListener("click", () => {
        settings = structuredClone(DEFAULT_SETTINGS);
        zenMode = false;
        persistSettings();
        syncControls();
        applyState();
        window.toastr?.info("Mobile Zen UI reset to defaults");
    });
}

/* ==========================================================================
   Bottom Quick Dock, Corner Zen Dot, Quick Sheet & Extensions Menu Entry
   ========================================================================== */

function clickDrawer(selector) {
    const el = document.querySelector(`${selector} .drawer-toggle`) || document.querySelector(selector);
    if (el) el.click();
}

function ensureBottomDock() {
    if (document.getElementById("mzu_bottom_dock_bar")) return;
    const dock = document.createElement("nav");
    dock.id = "mzu_bottom_dock_bar";
    dock.setAttribute("aria-label", "Mobile Zen quick navigation");

    const items = [
        { icon: "fa-comments", label: "Chats", action: () => clickDrawer("#rightNavHolder") },
        { icon: "fa-sliders", label: "AI", action: () => clickDrawer("#ai-config-button") },
        { icon: "fa-user", label: "Persona", action: () => clickDrawer("#persona-management-button") },
        { icon: "fa-palette", label: "Theme", action: openQuickSheet },
        { icon: "fa-eye-slash", label: "Zen", action: toggleZen },
    ];

    items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mzu-dock-btn";
        btn.innerHTML = `<i class="fa-solid ${item.icon}"></i><span>${item.label}</span>`;
        btn.addEventListener("click", item.action);
        dock.appendChild(btn);
    });

    document.body.appendChild(dock);
}

function toggleZen() {
    zenMode = !zenMode;
    applyState();
}

function ensureZenFab() {
    if (document.getElementById("mzu_zen_btn")) return;
    const btn = document.createElement("button");
    btn.id = "mzu_zen_btn";
    btn.type = "button";
    btn.title = "Toggle Zen Reading Mode";
    btn.innerHTML = '<i class="fa-solid fa-eye"></i>';
    btn.addEventListener("click", toggleZen);
    document.body.appendChild(btn);
}

function ensureQuickSheet() {
    if (document.getElementById("mzu_quick_overlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "mzu_quick_overlay";
    overlay.innerHTML = `
        <div class="mzu-quick-sheet" role="dialog" aria-label="Mobile Zen Quick Panel">
            <div class="mzu-quick-head">
                <strong>Mobile Zen Quick Panel</strong>
                <button type="button" class="mzu-quick-close" aria-label="Close">&times;</button>
            </div>
            <div class="mzu-section-label">Theme</div>
            <div class="mzu-quick-row" id="mzu_q_themes"></div>
            <div class="mzu-section-label">Message Style</div>
            <div class="mzu-quick-row" id="mzu_q_styles"></div>
            <div class="mzu-section-label">Quick Toggles</div>
            <div class="mzu-quick-row" id="mzu_q_toggles"></div>
        </div>
    `;

    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeQuickSheet();
    });
    overlay.querySelector(".mzu-quick-close").addEventListener("click", closeQuickSheet);

    document.body.appendChild(overlay);
    syncQuickSheet();
}

function syncQuickSheet() {
    const qThemes = document.getElementById("mzu_q_themes");
    const qStyles = document.getElementById("mzu_q_styles");
    const qToggles = document.getElementById("mzu_q_toggles");
    if (!qThemes || !qStyles || !qToggles) return;

    qThemes.innerHTML = "";
    THEMES.forEach((t) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `mzu-chip${settings.theme === t.id ? " is-active" : ""}`;
        chip.textContent = t.name;
        chip.addEventListener("click", () => {
            settings.theme = t.id;
            persistSettings();
            syncControls();
            applyState();
        });
        qThemes.appendChild(chip);
    });

    qStyles.innerHTML = "";
    [
        ["bubbles", "Bubbles"],
        ["cards", "Cards"],
        ["flat", "Flat"],
        ["compact", "Compact"],
    ].forEach(([id, label]) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `mzu-chip${settings.mesStyle === id ? " is-active" : ""}`;
        chip.textContent = label;
        chip.addEventListener("click", () => {
            settings.mesStyle = id;
            persistSettings();
            syncControls();
            applyState();
        });
        qStyles.appendChild(chip);
    });

    qToggles.innerHTML = "";
    const toggles = [
        {
            label: settings.avatars === "none" ? "Avatars: Off" : "Avatars: On",
            active: settings.avatars !== "none",
            onClick: () => { settings.avatars = settings.avatars === "none" ? "char" : "none"; },
        },
        {
            label: "Bottom Dock",
            active: settings.bottomDock,
            onClick: () => { settings.bottomDock = !settings.bottomDock; },
        },
        {
            label: "Timestamps",
            active: settings.showTimestamps,
            onClick: () => { settings.showTimestamps = !settings.showTimestamps; },
        },
        {
            label: "Zen Mode",
            active: zenMode,
            onClick: () => { zenMode = !zenMode; },
        },
    ];

    toggles.forEach((item) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `mzu-chip${item.active ? " is-active" : ""}`;
        chip.textContent = item.label;
        chip.addEventListener("click", () => {
            item.onClick();
            persistSettings();
            syncControls();
            applyState();
        });
        qToggles.appendChild(chip);
    });
}

function openQuickSheet() {
    syncQuickSheet();
    document.getElementById("mzu_quick_overlay")?.classList.add("is-open");
}

function closeQuickSheet() {
    document.getElementById("mzu_quick_overlay")?.classList.remove("is-open");
}

function addExtensionsMenuEntry() {
    const menu = document.getElementById("extensionsMenu");
    if (!menu || document.getElementById("mzu_wand_item")) return;

    const item = document.createElement("div");
    item.id = "mzu_wand_item";
    item.className = "list-group-item flex-container flexGap5 interactable";
    item.tabIndex = 0;
    item.innerHTML = '<i class="fa-solid fa-mobile-screen-button"></i><span>Mobile Zen Panel</span>';
    const openPanel = () => {
        menu.style.display = "none";
        openQuickSheet();
    };
    item.addEventListener("click", openPanel);
    item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openPanel();
        }
    });
    menu.appendChild(item);
}

/* ==========================================================================
   Tap-to-Reveal Message Actions & Virtual Keyboard Handling
   ========================================================================== */

function setupTapActions() {
    const chat = document.getElementById("chat");
    if (!chat) return;

    chat.addEventListener("click", (e) => {
        if (!document.body.classList.contains("mzu-active")) return;
        if (settings.actionsMode !== "tap") return;
        if (window.getSelection()?.toString().length) return;
        if (e.target.closest("button, a, input, textarea, select, summary, details, .mes_buttons, .extraMesButtons, .swipe_left, .swipe_right, .avatar")) {
            return;
        }
        const mes = e.target.closest(".mes");
        if (!mes) return;

        const alreadyFocused = mes.classList.contains("mzu-mes-focused");
        chat.querySelectorAll(".mes.mzu-mes-focused").forEach((m) => m.classList.remove("mzu-mes-focused"));
        if (!alreadyFocused) {
            mes.classList.add("mzu-mes-focused");
        }
    });
}

function setupViewportWatcher() {
    const updateHeight = () => {
        const vv = window.visualViewport;
        const height = vv ? vv.height : window.innerHeight;
        document.body.style.setProperty("--mzu-vh", `${Math.round(height)}px`);

        const keyboardOpen = vv ? (window.innerHeight - vv.height > 120) : false;
        document.body.classList.toggle("mzu-kb-open", keyboardOpen);
        applyState();
    };

    window.addEventListener("resize", updateHeight, { passive: true });
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", updateHeight, { passive: true });
    }
    updateHeight();
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */

jQuery(async () => {
    loadSettings();

    try {
        const htmlUrl = new URL("./settings.html", import.meta.url);
        const resp = await fetch(htmlUrl);
        const html = await resp.text();
        const container = document.getElementById("extensions_settings2") || document.getElementById("extensions_settings");
        if (container) {
            container.insertAdjacentHTML("beforeend", html);
        }
    } catch (err) {
        console.error("[Mobile Zen UI] Failed to load settings.html:", err);
    }

    ensureBottomDock();
    ensureZenFab();
    ensureQuickSheet();
    addExtensionsMenuEntry();
    syncControls();
    bindSettingsEvents();
    setupTapActions();
    setupViewportWatcher();
    applyState();
});
