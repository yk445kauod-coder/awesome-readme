# GitHub Action

Verify and score the caller's README on every pull request.

```yaml
name: README check
on: [pull_request]
jobs:
  readme:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: yk445kauod-coder/awesome-readme@main
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

The action runs `verify`, then `score`, then comments the score. Set `comment: 'false'` to skip the comment.
