#!/nodejs/bin/node
/**
 * Entrypoint for the GRAPES automation-runner image.
 *
 * The runtime image is distroless: there is no shell, npm or npx, so this
 * replaces the old entrypoint.sh. It runs one of a small set of commands with
 * the image's own Node binary:
 *
 *   (no arguments) | --version   print Node and Promptfoo versions
 *   promptfoo <args> | pf <args>  run the bundled, pinned Promptfoo CLI
 *   node <args>                   run Node directly
 *   npx [-y|--yes] promptfoo[@v] <args>
 *                                 compatibility: runs the bundled Promptfoo
 *                                 (the requested @version is ignored)
 *   help | --help                 show this list
 *
 * The child's exit code is passed through, and SIGINT/SIGTERM are forwarded
 * so `docker stop` and Ctrl-C work while this runs as PID 1.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { constants } from 'node:os';
import path from 'node:path';

const NODE = process.execPath;
const PROMPTFOO_DIR = process.env.PROMPTFOO_HOME || '/opt/promptfoo/node_modules/promptfoo';

function promptfoo() {
  const pkg = JSON.parse(readFileSync(path.join(PROMPTFOO_DIR, 'package.json'), 'utf8'));
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.promptfoo;
  return { version: pkg.version, bin: path.join(PROMPTFOO_DIR, bin) };
}

function usage(stream = process.stdout) {
  stream.write(
    [
      'Usage: docker run <image> <command> [args...]',
      '',
      'Commands:',
      '  promptfoo <args>   run Promptfoo (alias: pf), e.g. promptfoo eval -c promptfoo.yaml',
      '  node <args>        run Node.js',
      '  --version          print Node.js and Promptfoo versions (default)',
      '  help               show this help',
      '',
      'This image is distroless: there is no shell, npm or npx.',
      '',
    ].join('\n'),
  );
}

function run(file, args) {
  const child = spawn(file, args, { stdio: 'inherit' });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(sig, () => child.kill(sig));
  }
  child.on('error', (err) => {
    console.error(`entrypoint: failed to start ${file}: ${err.message}`);
    process.exit(127);
  });
  child.on('exit', (code, signal) => {
    process.exit(code ?? 128 + (constants.signals[signal] ?? 1));
  });
}

const [cmd, ...args] = process.argv.slice(2);

switch (cmd) {
  case undefined:
  case '--version':
  case 'version': {
    let pf = 'not installed';
    try {
      pf = promptfoo().version;
    } catch {
      /* reported as not installed */
    }
    console.log(`node ${process.version}\npromptfoo ${pf}`);
    break;
  }
  case 'help':
  case '--help':
  case '-h':
    usage();
    break;
  case 'promptfoo':
  case 'pf':
    run(NODE, [promptfoo().bin, ...args]);
    break;
  case 'node':
    run(NODE, args);
    break;
  case 'npx': {
    // Compatibility with `npx [--yes] promptfoo[@version] ...` invocations.
    const rest = [...args];
    while (rest[0] === '-y' || rest[0] === '--yes') rest.shift();
    const pkg = rest.shift() ?? '';
    if (!/^promptfoo(@.*)?$/.test(pkg)) {
      console.error(`entrypoint: npx is not available in this image; only "npx promptfoo" is supported (got "${pkg}").`);
      process.exit(64);
    }
    if (pkg.includes('@')) {
      console.error(`entrypoint: ignoring "${pkg}", using the bundled promptfoo ${promptfoo().version}.`);
    }
    run(NODE, [promptfoo().bin, ...rest]);
    break;
  }
  default:
    console.error(`entrypoint: unknown command "${cmd}".`);
    usage(process.stderr);
    process.exit(64);
}
