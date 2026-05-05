const fs = require('fs');
const path = require('path');

const uiDir = path.join(__dirname, 'src', 'components', 'ui');

// Get all .jsx and .js files
const files = fs.readdirSync(uiDir)
  .filter(f => f.endsWith('.jsx') || f.endsWith('.js'))
  .map(f => path.join(uiDir, f));

let totalFixed = 0;

for (const filePath of files) {
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // 1. Remove `export interface Xxx { ... }` blocks (multiline)
  content = content.replace(/export\s+interface\s+\w+[^{]*\{[^}]*\}\s*/g, '');

  // 2. Remove `interface Xxx { ... }` blocks (multiline)
  content = content.replace(/interface\s+\w+[^{]*\{[^}]*\}\s*/g, '');

  // 3. Remove `type Xxx = ...;` lines that span until semicolon at line end
  content = content.replace(/^type\s+\w+\s*=[\s\S]*?;\s*$/gm, '');
  // Also handle multiline type blocks that end with } but not inside JSX
  content = content.replace(/^type\s+\w+\s*=\s*\{[\s\S]*?\};\s*$/gm, '');

  // 4. Remove `: React.HTMLAttributes<...>` type annotations in arrow functions
  content = content.replace(/\(\s*\{([^}]*)\}\s*:\s*React\.[\w]+<[^>]*>\s*\)/g, '({ $1 })');

  // 5. Remove `: React.ComponentProps<...>` type annotations in arrow functions
  content = content.replace(/\(\s*\{([^}]*)\}\s*:\s*React\.ComponentProps<[^>]*>\s*\)/g, '({ $1 })');

  // 6. Remove & { ... } type intersection blocks in forwardRef
  // Pattern: React.forwardRef<HTMLXxx, SomeType & { ... }>
  content = content.replace(/React\.forwardRef<[^,]+,\s*[^>]*>/g, 'React.forwardRef');

  // 7. Remove ` & { inset?: boolean; }` type intersections
  content = content.replace(/\s*&\s*\{\s*\w+\??\s*:\s*[^}]*\}/g, '');

  // 8. Remove ComponentPropsWithoutRef<...> type annotations
  content = content.replace(/\(\s*\{([^}]*)\}\s*:\s*React\.ComponentPropsWithoutRef<[^>]*>\s*&?\s*\{[^}]*\}\s*\)/g, '({ $1 })');

  // 9. Remove ` as React.CSSProperties` assertions
  content = content.replace(/\s+as\s+React\.CSSProperties/g, '');

  // 10. Remove `export type CalendarProps = ...` style exports
  content = content.replace(/export\s+type\s+\w+\s*=\s*[^;]+;\s*/g, '');

  // 11. Fix any double blank lines that may have been created
  content = content.replace(/\n{3,}/g, '\n\n');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed:', path.basename(filePath));
    totalFixed++;
  }
}

console.log(`\nTotal files fixed: ${totalFixed}`);
