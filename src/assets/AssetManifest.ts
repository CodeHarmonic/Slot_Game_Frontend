/**
 * AssetManifest
 * ----------------
 * Centralized asset manifest for organizing and loading game assets.
 *
 * Folder Structure:
 * public/assets/
 * ├── ANIMATION/     ← Spine animations
 * ├── ART/symbols/   ← Symbol textures (gems, cards, wild, multipliers)
 * ├── FONTS/         ← Font files
 * └── UI/            ← UI assets (buttons, meters, panels, popups)
 */

export interface AssetManifest {
  bundles: AssetBundle[];
}

export interface AssetBundle {
  name: string;
  assets: AssetEntry[];
}

export interface AssetEntry {
  alias: string;
  src: string;
}

/**
 * Game manifest with actual asset paths
 */
export const defaultManifest: AssetManifest = {
  bundles: [
    // ============================================
    // LOAD FIRST - Essential for game start
    // ============================================

    // UI Buttons - Spin
    {
      name: "ui-buttons-spin",
      assets: [
        { alias: "btn-spin-normal", src: "UI/SPIN/spin_button.png" },
        { alias: "btn-spin-pressed", src: "UI/SPIN/pressed_spin_button.png" },
        { alias: "btn-spin-stop", src: "UI/SPIN/stop_button.png" },
        { alias: "btn-buy-play", src: "UI/SPIN/buy_&_play_button.png" },
      ],
    },

    // UI Buttons - Bet
    {
      name: "ui-buttons-bet",
      assets: [
        { alias: "btn-bet-add", src: "UI/BET/add.png" },
        { alias: "btn-bet-add-pressed", src: "UI/BET/add_pressed_state.png" },
        { alias: "btn-bet-minus", src: "UI/BET/minus.png" },
        { alias: "btn-bet-minus-pressed", src: "UI/BET/minus_pressed_state.png" },
        { alias: "btn-bet-counter", src: "UI/BET/bet_counter.png" },
        { alias: "btn-max-bet-active", src: "UI/BET/max_bet_active.png" },
        { alias: "btn-max-bet-disabled", src: "UI/BET/max_bet_disabled.png" },
        { alias: "btn-close", src: "UI/BET/close_icon.png" },
      ],
    },

    // UI Buttons - Turbo
    {
      name: "ui-buttons-turbo",
      assets: [
        { alias: "btn-turbo-default", src: "UI/TURBO SPIN/turbo_spin_default.png" },
        { alias: "btn-turbo-enabled", src: "UI/TURBO SPIN/turbo_spin_enabled.png" },
        { alias: "btn-turbo-disabled", src: "UI/TURBO SPIN/turbo_spin_disabled.png" },
        { alias: "btn-super-turbo", src: "UI/TURBO SPIN/super_turbo_spin_enabled.png" },
      ],
    },

    // UI Meters
    {
      name: "ui-meters",
      assets: [
        // Balance
        { alias: "meter-coin", src: "UI/METERS/BALANCE/coin-front 1.png" },
        { alias: "meter-balance-bg", src: "UI/METERS/BALANCE/profile_balance.png" },
        // Bet
        { alias: "meter-bet-frame", src: "UI/METERS/BET/max_bet_frame.png" },
        { alias: "meter-bet-counter", src: "UI/METERS/BET/total_bet_counter.png" },
        // Win
        { alias: "meter-win-frame", src: "UI/METERS/WIN/bottom_bar_ui_frame.png" },
        { alias: "meter-win-bar", src: "UI/METERS/WIN/top_bottom_bar.png" },
        { alias: "meter-total-win", src: "UI/METERS/WIN/total_win.png" },
      ],
    },

    // Symbols - Reel symbols
    {
      name: "symbols",
      assets: [
        { alias: "gem_blue",  src: "ART/symbols/blue_tile_with_gem.png" },
        { alias: "gem_green", src: "ART/symbols/green_tile_with_gem.png" },
        { alias: "gem_red",   src: "ART/symbols/red_tile_with_gem.png" },
        { alias: "card_a",    src: "ART/symbols/a_tile.png" },
        { alias: "card_j",    src: "ART/symbols/j_tile.png" },
        { alias: "card_k",    src: "ART/symbols/k_tile.png" },
        { alias: "card_q",    src: "ART/symbols/q_tile.png" },
        { alias: "wild",      src: "ART/symbols/wild_tile_whole.png" },
      ],
    },

    // Symbols - Multipliers (bonus feature)
    {
      name: "symbols-multipliers",
      assets: [
        { alias: "mult_1x",  src: "ART/symbols/flower_grey_1x.png" },
        { alias: "mult_2x",  src: "ART/symbols/flower_green_2x.png" },
        { alias: "mult_3x",  src: "ART/symbols/flower_sky_3x.png" },
        { alias: "mult_5x",  src: "ART/symbols/flower_blue_5x.png" },
        { alias: "mult_10x", src: "ART/symbols/flower_purple_10x.png" },
        { alias: "mult_15x", src: "ART/symbols/flower_red_15x.png" },
      ],
    },

    // Fonts
    {
      name: "fonts",
      assets: [
        { alias: "font-regular", src: "FONTS/gentium_book_plus/GentiumBookPlus-Regular.ttf" },
        { alias: "font-bold", src: "FONTS/gentium_book_plus/GentiumBookPlus-Bold.ttf" },
        { alias: "font-italic", src: "FONTS/gentium_book_plus/GentiumBookPlus-Italic.ttf" },
        { alias: "font-bold-italic", src: "FONTS/gentium_book_plus/GentiumBookPlus-BoldItalic.ttf" },
      ],
    },

    // ============================================
    // LAZY LOAD - Load in background or on trigger
    // ============================================

    // Spine Animations - Symbol (win glow effects)
    {
      name: "spine-symbol",
      assets: [
        { alias: "spine-symbol", src: "ANIMATION/Symbol/symbol.json" },
      ],
    },

    // Spine Animations - Entry
    {
      name: "spine-entry",
      assets: [
        { alias: "spine-entry", src: "ANIMATION/Entry/entry.json" },
      ],
    },

    // Spine Animations - UI
    {
      name: "spine-ui",
      assets: [
        { alias: "spine-ui-animation", src: "ANIMATION/UI_animations/UI_animation.json" },
      ],
    },

    // Spine Animations - Loading
    {
      name: "spine-loading",
      assets: [
        { alias: "spine-loading", src: "ANIMATION/loading/Loading.json" },
      ],
    },

    // UI Panels - Settings
    {
      name: "ui-panels-settings",
      assets: [
        { alias: "panel-settings-icon", src: "UI/PANELS/SETTINGS/settings_icon.png" },
        { alias: "panel-info-icon", src: "UI/PANELS/SETTINGS/info_icon.png" },
        { alias: "panel-mute-icon", src: "UI/PANELS/SETTINGS/mute_icon.png" },
        { alias: "panel-volume-icon", src: "UI/PANELS/SETTINGS/volume_icon.png" },
        { alias: "panel-volume-icon-2", src: "UI/PANELS/SETTINGS/volume_icon_2.png" },
        { alias: "panel-auto-spin-icon", src: "UI/PANELS/SETTINGS/auto_spin_icon.png" },
        { alias: "panel-close-icon", src: "UI/PANELS/SETTINGS/close_icon.png" },
        { alias: "panel-apply-btn", src: "UI/PANELS/SETTINGS/apply_button.png" },
        { alias: "panel-slider", src: "UI/PANELS/SETTINGS/slider_ui.png" },
        { alias: "panel-slider-muted", src: "UI/PANELS/SETTINGS/muted_slider_ui.png" },
        { alias: "panel-volume-frame", src: "UI/PANELS/SETTINGS/volume_control_frame.png" },
      ],
    },

    // UI Panels - Info
    {
      name: "ui-panels-info",
      assets: [
        { alias: "panel-info-close", src: "UI/PANELS/INFO/close_icon.png" },
        { alias: "panel-info-frame", src: "UI/PANELS/INFO/frame_text_gradient.png" },
        { alias: "panel-how-to-play", src: "UI/PANELS/INFO/how_to_play.png" },
      ],
    },

    // UI Popups - Auto Spin
    {
      name: "ui-popups-autospin",
      assets: [
        { alias: "popup-autospin-frame", src: "UI/POPUPS/AUTO SPIN/auto_spin_frame.png" },
        { alias: "popup-autospin-checkbox", src: "UI/POPUPS/AUTO SPIN/checkbox.png" },
        { alias: "popup-autospin-unchecked", src: "UI/POPUPS/AUTO SPIN/unchecked_box.png" },
        { alias: "popup-autospin-close", src: "UI/POPUPS/AUTO SPIN/close_icon.png" },
        { alias: "popup-autospin-start", src: "UI/POPUPS/AUTO SPIN/start_button.png" },
        { alias: "popup-autospin-ratio", src: "UI/POPUPS/AUTO SPIN/ratio_button.png" },
        { alias: "popup-autospin-ratio-disabled", src: "UI/POPUPS/AUTO SPIN/disabled_ratio_button.png" },
        { alias: "popup-autospin-counter", src: "UI/POPUPS/AUTO SPIN/counter_field_ui.png" },
        { alias: "popup-autospin-bet-frame", src: "UI/POPUPS/AUTO SPIN/counter_bet_frame.png" },
        { alias: "popup-autospin-selected", src: "UI/POPUPS/AUTO SPIN/selected_bet_frame.png" },
        { alias: "popup-autospin-gold-line", src: "UI/POPUPS/AUTO SPIN/gold_line.png" },
      ],
    },

    // UI Popups - Bonus
    {
      name: "ui-popups-bonus",
      assets: [
        { alias: "popup-bonus-icon", src: "UI/POPUPS/BONUS/bonus_icon.png" },
        { alias: "popup-buy-bonus", src: "UI/POPUPS/BONUS/buy_bonus.png" },
        { alias: "popup-bonus-chest", src: "UI/POPUPS/BONUS/buy_bonus_chest.png" },
        { alias: "popup-bonus-play-btn", src: "UI/POPUPS/BONUS/buy_play_button.png" },
        { alias: "popup-chest-coins", src: "UI/POPUPS/BONUS/chest_coins.png" },
        { alias: "popup-chest-down", src: "UI/POPUPS/BONUS/chest_down.png" },
        { alias: "popup-chest-lid", src: "UI/POPUPS/BONUS/chest_lid.png" },
        { alias: "popup-chest-lock", src: "UI/POPUPS/BONUS/chest_lock.png" },
        { alias: "popup-chest-mid-down", src: "UI/POPUPS/BONUS/chest_mid_down.png" },
        { alias: "popup-chest-mid-top", src: "UI/POPUPS/BONUS/chest_mid_top.png" },
      ],
    },

    // UI Popups - Errors
    {
      name: "ui-popups-errors",
      assets: [
        { alias: "popup-error-frame", src: "UI/POPUPS/ERRORS/error_frame.png" },
        { alias: "popup-error-ok-btn", src: "UI/POPUPS/ERRORS/ok_button_frame.png" },
      ],
    },

    // UI Popups - Loading
    {
      name: "ui-popups-loading",
      assets: [
        { alias: "popup-loader-0", src: "UI/POPUPS/LOADING/loader_0%.png" },
        { alias: "popup-loader-100", src: "UI/POPUPS/LOADING/loader_100%.png" },
      ],
    },

    // UI Popups - Coins
    {
      name: "ui-popups-coins",
      assets: [
        { alias: "popup-coins", src: "UI/POPUPS/Coins/coins.png" },
      ],
    },

    // UI Popups - Extra Bets
    {
      name: "ui-popups-extrabets",
      assets: [
        { alias: "popup-toggle-switch", src: "UI/POPUPS/EXTRA BETS/toggle_switch.png" },
      ],
    },

    // UI Popups - Lobby
    {
      name: "ui-popups-lobby",
      assets: [
        { alias: "popup-lobby-arrow-left", src: "UI/POPUPS/LOBBY/arrow_left_inactive.png" },
        { alias: "popup-lobby-arrow-right", src: "UI/POPUPS/LOBBY/arrow_right_active.png" },
        { alias: "popup-lobby-slider", src: "UI/POPUPS/LOBBY/border_slider.png" },
        { alias: "popup-lobby-chilli", src: "UI/POPUPS/LOBBY/chilli_icon.png" },
        { alias: "popup-lobby-loading-active", src: "UI/POPUPS/LOBBY/loading_icon_active.png" },
        { alias: "popup-lobby-loading-inactive", src: "UI/POPUPS/LOBBY/loading_icon_inActive.png" },
      ],
    },
  ],
};
