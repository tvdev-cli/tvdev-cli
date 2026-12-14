export const USAGE = `Usage: tvdev [options]

Universal TUI manager for Smart TV development (LG webOS, Samsung Tizen, Amazon Fire TV, Android TV).
Run it without options in an interactive terminal to open the TUI.

Options:
  -h, --help      Show this help and exit
  -v, --version   Print the version and exit
  --headless      Render the first screen once without reading the keyboard, then exit
`;

const MODE_BY_FLAG = {
  '-h': 'help',
  '--help': 'help',
  '-v': 'version',
  '--version': 'version',
  '--headless': 'headless',
};

export function parseCliArgs(argv) {
  const [first, ...rest] = argv;
  if (first === undefined) {
    return { mode: 'interactive' };
  }
  const mode = MODE_BY_FLAG[first];
  if (!mode) {
    return { mode: 'invalid', argument: first };
  }
  if (rest.length > 0) {
    return { mode: 'invalid', argument: rest[0] };
  }
  return { mode };
}
