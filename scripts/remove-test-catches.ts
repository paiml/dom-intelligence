#!/usr/bin/env -S deno run --allow-read --allow-write

// Script to clean up test files by removing try-catch blocks that expected network failures

const testFiles = [
  "tests/property/analyzer_property_test.ts",
  "tests/property/extractor_property_test.ts",
];

for (const file of testFiles) {
  const content = await Deno.readTextFile(file);
  
  // Remove try-catch blocks that contain "test skipped" console.logs
  const cleaned = content.replace(
    /(\s*)try \{([\s\S]*?)\} catch.*?\{[\s\S]*?console\.log\(.*?test skipped.*?\);?[\s\S]*?\}/g,
    (match, indent, tryContent) => {
      // Return just the try content without the try-catch wrapper
      return tryContent.split('\n').map((line, i) => {
        if (i === 0) return line;
        // Remove one level of indentation
        return line.replace(/^ {4}/, '');
      }).join('\n');
    }
  );
  
  await Deno.writeTextFile(file, cleaned);
  console.log(`✅ Cleaned ${file}`);
}

console.log("🎉 All test files cleaned!");