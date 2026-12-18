"""Count whitespace-separated words in a line of text."""

import argparse
import os


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("text")
    args = parser.parse_args()
    label = os.environ.get("COUNT_LABEL", "Words")
    print(f"{label}: {len(args.text.split())}")


if __name__ == "__main__":
    main()
