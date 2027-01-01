export const THEME_KEY = 'sportlk_admin_theme';
export const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Runs in <head> before the first paint, so the page never shows the wrong theme first. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia(${JSON.stringify(DARK_QUERY)}).matches?"dark":"light";
document.documentElement.setAttribute("data-theme",t)})()`;
