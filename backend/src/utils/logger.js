/**
 * ═══════════════════════════════════════════════════════════════════
 * SIMPLE LOGGING UTILITY
 * ═══════════════════════════════════════════════════════════════════
 * Provides timestamped, leveled console logging.
 * Architecture Decision: Kept minimal (no external dependency like
 * winston/pino) since this is a local research tool, not a
 * production service. Easy to swap later if needed.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Logger simple. Fournit niveaux DEBUG/INFO/WARN/ERROR et timestamps.
Conserve console natif pour simplicité locale.
*/

const LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const CURRENT_LEVEL = LEVELS.DEBUG;

const timestamp = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

const colorize = (level) => {
  const colors = {
    DEBUG: '\x1b[36m', // Cyan
    INFO: '\x1b[32m',  // Green
    WARN: '\x1b[33m',  // Yellow
    ERROR: '\x1b[31m', // Red
  };
  const reset = '\x1b[0m';
  return `${colors[level]}[${level}]${reset}`;
};

export const logger = {
  debug: (...args) => {
    if (CURRENT_LEVEL <= LEVELS.DEBUG) {
      console.log(`${timestamp()} ${colorize('DEBUG')}`, ...args);
    }
  },
  info: (...args) => {
    if (CURRENT_LEVEL <= LEVELS.INFO) {
      console.log(`${timestamp()} ${colorize('INFO')}`, ...args);
    }
  },
  warn: (...args) => {
    if (CURRENT_LEVEL <= LEVELS.WARN) {
      console.warn(`${timestamp()} ${colorize('WARN')}`, ...args);
    }
  },
  error: (...args) => {
    if (CURRENT_LEVEL <= LEVELS.ERROR) {
      console.error(`${timestamp()} ${colorize('ERROR')}`, ...args);
    }
  },
};
