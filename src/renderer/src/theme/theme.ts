export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'dear-electron-theme';

export function getThemeMode(): ThemeMode {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
    }
    return 'system';
}

export function setThemeMode(mode: ThemeMode): void {
    localStorage.setItem(THEME_KEY, mode);
    applyThemeMode(mode);
}

export function applyThemeMode(mode: ThemeMode): void {
    const systemDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = mode === 'dark' || (mode === 'system' && systemDarkMode);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
}

export function initTheme(): void {
    applyThemeMode(getThemeMode());

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', () => {
        if (getThemeMode() === 'system') {
            applyThemeMode('system');
        }
    });
}