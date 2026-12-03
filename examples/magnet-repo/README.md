# tinyurl-cli

Shorten URLs from your terminal. One command, no account.

![tinyurl-cli shortening a link in the terminal](docs/demo.svg)

```bash
npx tinyurl-cli https://example.com
# https://tinyurl.com/abc123
```

Live demo: https://example.com/tinyurl-cli (try it in the browser)

## For contributors

tinyurl-cli is a small, friendly place to make your first open source pull request.

- **Tiny codebase.** One file to read, so you can understand all of it in ten minutes.
- **No setup pain.** Node 18 and `npm install`. No accounts, keys or services.
- **Fast reviews.** Maintainers review every PR within 3 days.

### Your first PR in 15 minutes

```bash
git clone https://github.com/acme/tinyurl-cli.git
cd tinyurl-cli
npm install
npm test
```

Good first changes:

| Area | Where | Example |
|---|---|---|
| Error messages | `src/index.js` | Print a clear message when the network is down |
| Aliases | `src/index.js` | Support a custom alias (`--alias my-link`) |
| Tests | `test/` | Cover the usage message |

### How to contribute

1. Find an [open good first issue](https://github.com/acme/tinyurl-cli/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee) and comment `/assign`.
2. Fork, branch from `main`, make your change.
3. Run `npm test` and open a PR that says `Closes #<issue>`.

**[CONTRIBUTING.md](./CONTRIBUTING.md)** has the details. Questions are welcome in [Discussions](https://github.com/acme/tinyurl-cli/discussions).

## Contributors

<a href="https://github.com/acme/tinyurl-cli/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=acme/tinyurl-cli" alt="tinyurl-cli contributors" />
</a>

## License

MIT
