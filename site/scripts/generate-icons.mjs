import { writeFile } from 'node:fs/promises';
import { faArrowLeft, faArrowRight, faCalendarDay, faSun, faMoon, faDesktop, faChevronLeft, faChevronRight, faChevronDown, faHouse } from '@fortawesome/free-solid-svg-icons';

const icons = { 'arrow-left': faArrowLeft, 'arrow-right': faArrowRight, calendar: faCalendarDay, sun: faSun, moon: faMoon, desktop: faDesktop, 'chevron-left': faChevronLeft, 'chevron-right': faChevronRight, 'chevron-down': faChevronDown, home: faHouse };
const symbols = Object.entries(icons).map(([name, { icon: [width, height, , , paths] }]) =>
  `<symbol id="${name}" viewBox="0 0 ${width} ${height}">${[paths].flat().map(d => `<path d="${d}"/>`).join('')}</symbol>`,
);
await writeFile(new URL('../public/icons.svg', import.meta.url),
  `<!-- Font Awesome Free by @fontawesome - https://fontawesome.com | Icons: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) -->\n<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>\n`);
