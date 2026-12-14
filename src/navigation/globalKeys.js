export const GLOBAL_ACTIONS = {
  EXIT: 'exit',
  FOCUS_SIDEBAR: 'focusSidebar',
  SWITCH_PLATFORM: 'switchPlatform',
  MOVE_UP: 'moveUp',
  MOVE_DOWN: 'moveDown',
  OPEN_SCREEN: 'openScreen',
  NONE: 'none',
};

export function resolveGlobalKey({ input, key, sidebarFocused }) {
  if (key.ctrl && input === 'c') return GLOBAL_ACTIONS.EXIT;
  if (!sidebarFocused) return key.escape ? GLOBAL_ACTIONS.FOCUS_SIDEBAR : GLOBAL_ACTIONS.NONE;
  if (input === 'q') return GLOBAL_ACTIONS.EXIT;
  if (input === 'p') return GLOBAL_ACTIONS.SWITCH_PLATFORM;
  if (key.upArrow) return GLOBAL_ACTIONS.MOVE_UP;
  if (key.downArrow) return GLOBAL_ACTIONS.MOVE_DOWN;
  if (key.return) return GLOBAL_ACTIONS.OPEN_SCREEN;
  return GLOBAL_ACTIONS.NONE;
}
