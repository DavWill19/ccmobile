const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'node_modules', 'native-base', 'src');

const shims = [
  {
    file: path.join(root, 'components', 'primitives', 'Icon', 'Icons.tsx'),
    content: "export * from './index';\n",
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
