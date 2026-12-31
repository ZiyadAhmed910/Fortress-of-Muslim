// Prayer Times, Qibla, Tasbih and the Islamic calendar sit behind one "Prayer" button on the nav,
// which opens a sub-bar for them. The calendar joined in 0.46.0 because it is glanced at like the
// others; a fifth member should be as deliberate a choice.
//
// Customize Layout, which could switch tabs off, was removed: it made every feature harder to ship for
// little gain. Its old `fortress_layout_config` key is left where it is; nothing reads it.
export const WORSHIP_TABS = ['prayerTimes', 'qibla', 'tasbih', 'calendar'];
