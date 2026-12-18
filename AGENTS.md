# Jianju agent guide

Jianju is a Simplified Chinese subtitle editing tool. Users apply one operation, review the result in place, edit it by hand, and repeat. Keep all text processing in the browser. Never upload or persist user scripts.

## Project language

- Write every `AGENTS.md` entirely in English, including future edits and any directory-specific instructions.
- Use natural Simplified Chinese for the interface, accessibility labels, user messages, README, contribution and deployment guides, and release notes. Keep the interface single-language unless the maintainer requests otherwise.
- Use English for file and directory names, identifiers, and branch names. Chinese is welcome in code comments, test cases, commit messages, and PR descriptions. Use anonymized examples.
- Simplified Chinese is the primary test language. Do not claim full support for other languages without corresponding tests.

## Documentation is part of every change

Check documentation impact on every repository update. Update all affected documents in the same PR without waiting for a separate request. Leave accurate, unrelated documents alone.

- Update [README.md](README.md) for changes to behavior, examples, setup, or downloads.
- Update [CONTRIBUTING.md](CONTRIBUTING.md) for development, testing, versioning, or release procedures. Keep agent instructions in sync with project decisions.
- Update [docs/deployment.md](docs/deployment.md) for changes to static assets, hosting requirements, or deployment checks.
- For a release, write the upgrade guide in `docs/releases/vX.Y.Z.md` relative to the previous stable version. Preserve historical release notes.
- Check affected links, commands, examples, and file lists against the actual changes before submitting the PR.

## Development, releases, and deployment

- Start a topic branch from the latest `main`. All changes to protected `main`, including documentation, must go through a pull request. Respect required checks and reviews.
- Edit `web/` as the source of truth. After web changes, run `npm test` and `npm run build`, check both editions, and commit the regenerated `jianju.html`. Never edit the generated file directly.
- Follow [the version policy](CONTRIBUTING.md). Public UI previews before a major release get tags only. Functional candidates use internal names without public tags or releases. Documentation-only changes do not require a version bump, tag, or release.
- Before a stable release, match the footer, `package.json`, offline build, and release notes. Package the merged commit and verify both archives and their checksums.
- The maintainer deploys the static site to Alibaba Cloud manually. Merging a PR or publishing a GitHub Release does not deploy the site. Keep deployment separate unless explicitly requested.

## Design reviews

Follow `.design-rules/SKILL.md`, which names every guideline file, and load the relevant
`.design-rules/references/hig/*.md` files before giving design feedback.

The design should help users find an operation quickly, read for long periods, and keep their place.

- **Reading:** Preserve the single editor, toolbar order, seven independent text operations on the right, separate editor and LRC tabs, existing copy, rounded corners, and header spacing. Use rem units and respect browser zoom. At default desktop settings, use 15px for editor text and operation titles, 16px for panel headings, 14px for inputs and buttons, and 13px for labels and hints.
- **Subtitle files:** Keep file checks separate from the editor and its history. Switching tabs must preserve selection, scroll positions, undo history, the selected file, and any available downloads. Require explicit start and end times, report malformed input without guessing, and change only failing boundaries after confirmation. Use synthetic fixtures in tests and CI. Never commit user files, filenames, or excerpts.
- **Hierarchy:** Use the v3.0.0 palette from RC3. Users preferred RC1's clear action hierarchy and RC2's type sizes and fixed editor. Keep input outlines distinct, tint the per-operation buttons, and reserve a solid fill for copying all text. Keep dividers and hints quieter than controls. Avoid large bright fills in dark mode.
- **Contrast:** Check light and dark appearances, both empty and with a long script. Make input boundaries and enabled states recognizable without hovering. Target at least 4.5:1 for normal text and 3:1 for field boundaries and focus rings against adjacent surfaces. Check hover, pressed, selection, validation errors, keyboard focus, and increased contrast.
- **Scrolling:** On desktop, scroll the editor and operation panel independently. Wheel, trackpad, keyboard paging, and expanding help must not move the editor or its contents, even at scroll boundaries. Keep narrow screens in a single column with page scrolling.
- **Verification:** Select text midway through a long script. Scroll the operation panel to the bottom and back. Verify the editor position, text scroll offset, and selection. Cover short laptop windows, common zoom levels, both appearances, and phone widths.
