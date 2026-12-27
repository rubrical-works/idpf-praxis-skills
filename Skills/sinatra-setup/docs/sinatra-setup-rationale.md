# sinatra-setup Rationale

Preserved prose from the original SKILL.md. SKILL.md holds the workflow; this file documents the volatile-knob extraction decisions.

## Why per-platform install commands

Ruby installation differs sharply across platforms — Windows uses RubyInstaller (a downloaded executable), macOS uses brew, Linux uses the distro package manager. The config records each as a separate entry under `platformInstall.<platform>` with its own template. The Windows entry carries the URL since there is no command-line installer; the others carry shell commands. The Linux command includes `build-essential` because Puma compiles a C extension.

## Why a `gemfileTemplate` instead of inline prose

The Gemfile boilerplate drifts when RubyGems changes its canonical source URL or when a new version of Sinatra requires additional gems, as Sinatra 4 did with `rackup` and a server gem. Pinning the template in JSON (`starterGem.gemfileTemplate`) means a Gemfile-content change is a JSON edit, not a hunt through prose.

## Auto-installed gems

`starterGem._autoInstalled` lists Sinatra's runtime dependencies (logger, mustermann, rack, rack-protection, rack-session, tilt). The skill uses this only to set user expectations about what `bundle list` will show. Underscore prefix marks it as non-required by the schema.

## `bundle exec ruby app.rb`

The recommended run command is `bundle exec ruby app.rb` rather than `ruby app.rb` — `bundle exec` ensures the gem versions resolved by Bundler are the ones actually used at runtime. Recorded as `verify.runApp` so the skill can reference it without re-explaining.

## Permission fallbacks without sudo

Gems are never installed with `sudo`. A denied `bundle install` moves the gems into the project (`envManagement.bundleLocalPathConfigCommand`, then `bundleInstallCommand`), and a denied `gem install bundler` uses `envManagement.bundlerInstallUserFallback`. A Ruby version manager avoids both.
