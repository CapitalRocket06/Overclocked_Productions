// Everything you are likely to change is here.
const CONFIG = {
  siteName: 'Overclocked Production',
  tagline: 'Plan it. Lay it out. Watch it run.',
  description: 'A free factory planner: work out every machine and raw material, lay the factory out on foundations at true scale, and watch the items move.',
  domain: '',                       // For example 'https://overclocked.example'. Used in sharing tags once you have a domain.
  contact: '',                      // Email address or web link. The footer shows "Contact" once this is filled in.
  hideFromSearch: true,             // true = ask search engines not to list the site. Set to false at launch.

  colors: {
    dark:  { accent: '#F2913D', accentText: '#1E2126', bg: '#1E2126', panel: '#2B2F36', line: '#454B55', text: '#F1EFEA', muted: '#A9ADB5', link: '#6FB1D6', ok: '#6BBF73', warn: '#F0C94A', bad: '#E5645A', floor: '#33383F', raise: '#363B43' },
    light: { accent: '#F2913D', accentText: '#1E2126', bg: '#E9E6DF', panel: '#F8F6F1', line: '#C3BFB5', text: '#24272C', muted: '#62656C', link: '#1F6A94', ok: '#2F7D38', warn: '#8A6500', bad: '#B93A30', floor: '#D8D4CA', raise: '#ECE8DF' }
  },

  ads: {
    on: false,                      // One switch for every ad. Add ?ads=preview to the address to see the positions.
    publisherId: '',                // 'ca-pub-0000000000000000'
    slots: {                        // The ad unit ID of each position, from AdSense
      calcSide: '',                 // Calculator, right column, 300 x 600
      calcBelow: '',                // Calculator, below the results, 970 x 90, 728 x 90 or 300 x 250 on phones
      calcMiddle: '',               // Calculator, between two long result sections
      layoutSide: '',               // Layout on wide screens, 300 x 600 or 160 x 600
      layoutBelow: ''               // Layout on smaller screens, below the workspace
    }
  },

  planner: {
    bestBelt: 6,                    // Fastest belt mark a new plan may use
    bestPipe: 2,
    floorHeight: 16,                // Metres between floors in a new plan
    machinesPerRow: 10,             // "Send to layout" starts a new row after this many machines
    itemLength: 1.2,                // Metres of belt one item takes up. Sets how fast each belt mark looks.
    shareLimit: 12000               // Longest share link, in characters. Larger plans are offered as a file.
  }
};

// Applies the settings above before the page is drawn
(() => {
  if (CONFIG.hideFromSearch) { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.append(m); }
  const css = (sel, c) => `${sel}{${Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';')}}`;
  const s = document.createElement('style');
  s.textContent = css(':root', CONFIG.colors.dark) + css(':root[data-theme=light]', CONFIG.colors.light);
  document.head.append(s);
  try { document.documentElement.dataset.theme = JSON.parse(localStorage.getItem('ocp:prefs') || '{}').theme || 'dark'; } catch { document.documentElement.dataset.theme = 'dark'; }
})();
