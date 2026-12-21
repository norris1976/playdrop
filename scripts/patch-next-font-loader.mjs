import fs from "node:fs";

/**
 * Google Fonts sometimes returns extensionless /l/font?kit= URLs.
 * next@15.5 reads the file extension with a non-null regex and crashes the
 * production build (vercel/next.js#99114). The bytes are still woff2.
 * The upstream fix is in Next 16; this keeps the 15.5 webpack loader alive.
 */
const file = new URL(
  "../node_modules/next/dist/compiled/@next/font/dist/google/loader.js",
  import.meta.url,
);

const crash =
  "/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]";
const fixed =
  '/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)?.[1] ?? "woff2"';

if (!fs.existsSync(file)) {
  console.warn("next/font loader not found; skipping extensionless URL patch");
  process.exit(0);
}

const source = fs.readFileSync(file, "utf8");
if (source.includes(fixed)) {
  process.exit(0);
}
if (!source.includes(crash)) {
  console.warn("next/font loader layout changed; skipping extensionless URL patch");
  process.exit(0);
}

fs.writeFileSync(file, source.replace(crash, fixed));
console.log("Patched next/font for extensionless Google Font URLs");
