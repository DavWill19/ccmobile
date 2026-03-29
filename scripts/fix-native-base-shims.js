const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'node_modules', 'native-base', 'src');

const shims = [
  {
    file: path.join(root, 'components', 'primitives', 'Icon', 'Icons.tsx'),
    content: "export * from './index';\n",
  },
  {
    file: path.join(root, 'components', 'primitives', 'Icon', 'Icons', 'questionIconPath.ts'),
    content:
      "export const questionOutlineIconPath = [\n  {\n    d: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 17a1.25 1.25 0 110-2.5A1.25 1.25 0 0112 19zm1.1-5.35c-.55.32-.8.58-.8 1.1v.25h-1.9v-.38c0-1.13.56-1.88 1.55-2.45.74-.43 1.15-.79 1.15-1.45 0-.75-.56-1.26-1.45-1.26-.89 0-1.52.44-2.09 1.14l-1.38-1.06c.82-1.17 1.99-1.9 3.53-1.9 1.93 0 3.42 1.08 3.42 2.89 0 1.39-.77 2.18-2.03 2.92z'\n  }\n];\n",
  },
  {
    file: path.join(root, 'components', 'composites', 'Typeahead', 'useTypeahead.ts'),
    content:
      "export const useTypeahead = (..._args: any[]) => ({\n  isOpen: false,\n  inputValue: '',\n  setInputValue: () => {},\n  getInputProps: () => ({}),\n  getMenuProps: () => ({}),\n  getItemProps: () => ({}),\n});\n",
  },
];

for (const shim of shims) {
  fs.mkdirSync(path.dirname(shim.file), { recursive: true });
  if (!fs.existsSync(shim.file)) {
    fs.writeFileSync(shim.file, shim.content, 'utf8');
    console.log('Created shim:', path.relative(process.cwd(), shim.file));
  }
}
