#!/usr/bin/env node
// TODO: support custom aliases
// FIXME: no error message when the network is down
const url = process.argv[2];
if (!url) {
  console.error('usage: tinyurl <url>');
  process.exit(1);
}
fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`)
  .then((r) => r.text())
  .then((short) => console.log(short));
