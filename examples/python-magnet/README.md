# wordcount

Count whitespace-separated words in a line of text. The CLI uses the Python standard library and runs offline. No accounts or API keys are required.

![Terminal showing a two-word count](demo.svg)

[Open the terminal demo](https://github.com/Priyanshu-byte-coder/contributor-magnet/blob/main/examples/python-magnet/demo.svg)

## Try it

From this directory, pass a single quoted argument. Quoting keeps the shell from splitting the sentence before Python sees it.

```bash
python wordcount.py "hello world"
# Words: 2
python wordcount.py ""
# Words: 0
```

Spaces, tabs and line breaks all separate words. Repeated spaces count as a single boundary. The program leaves punctuation attached to each word, so `"red,blue"` counts as one word and `"red, blue"` as two.

## Change the output label

Set the optional `COUNT_LABEL` environment variable in your shell. The default is `Words`. In a POSIX shell you can change the label for just one invocation:

```bash
COUNT_LABEL=Total python wordcount.py "one two three"
# Total: 3
```

See [the example environment](.env.example) for the default. The script reads the process environment directly. It does not load a file on startup.

## Contributing

To run the tests, create an isolated environment with Python 3.10 or later. The only development dependency is pytest.

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest
```

A good first issue is to add a test for a new whitespace example. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup on Windows, how to claim work and the review checklist.

This is an example project. The `acme/wordcount` links and sponsor handle in its community files are placeholders. Replace them before publishing a standalone copy. See the [contributors to the parent project](https://github.com/Priyanshu-byte-coder/contributor-magnet/graphs/contributors).
