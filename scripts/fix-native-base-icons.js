const fs = require('fs');
const path = require('path');

const target = path.join(
  __dirname,
  '..',
  'node_modules',
  'native-base',
  'src',
  'components',
  'primitives',
  'Icon',
  'Icons.tsx'
);

try {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, "export * from './index';\n", 'utf8');
    console.log('Created native-base Icons.tsx shim');
  } else {
    console.log('native-base Icons.tsx shim already present');
  }
} catch (err) {
  console.error('Failed to create native-base Icons.tsx shim:', err);
  process.exit(1);
}
