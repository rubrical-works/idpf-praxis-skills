# Sinatra Setup Verification Checklist
**Version:** v0.33.0
Version floors, install commands and the Gemfile template are in `sinatra-setup.config.json`.
## Expected Project
```
my-project/
├── Gemfile
├── Gemfile.lock   (created by bundle install)
└── app.rb
```
`Gemfile` (that exact name, no extension):
```ruby
source 'https://rubygems.org'

gem 'sinatra'
gem 'rackup'
gem 'puma'
```
To hold Sinatra on its current major version, write `gem 'sinatra', '~> 4.2'`.
## Verification Commands
Run these from the project folder.
| Command | Expected |
|---------|----------|
| `ruby --version` | 3.3 or later |
| `bundle --version` | A version number such as `4.1.3` (Bundler 2 prints `Bundler version 2.x.x`) |
| `bundle list` | Includes `sinatra`, `rackup` and `puma` |
| `bundle exec ruby -e "require 'sinatra/base'; puts Sinatra::VERSION"` | A 4.x version such as `4.2.2` |
| `bundle check` | `The Gemfile's dependencies are satisfied` (otherwise run `bundle install`) |
To see which Ruby is in use: `which ruby` (macOS/Linux) or `where ruby` (Windows). On macOS, `/usr/bin/ruby` is the system Ruby and must not be used.
## Quick Start Test
1. Create `test.rb`:
   ```ruby
   require 'sinatra'

   get '/' do
     'Sinatra works!'
   end
   ```
2. Run `bundle exec ruby test.rb`. Expect a line like `== Sinatra (v4.x.x) has taken the stage on 4567`.
3. Open http://localhost:4567 and check that it shows "Sinatra works!".
4. Stop the server with Ctrl+C, then delete `test.rb`.
## Common Problems and Solutions
### "ruby: command not found"
Ruby is not installed or not on PATH. Install it as `platformInstall` in the config describes, open a new terminal and run `ruby --version`.
### "Could not locate Gemfile"
The current folder is not the project folder, or the Gemfile is missing. Check with `pwd` and `ls` (`cd` and `dir` on Windows).
### "Permission denied" during bundle install
There is no write access to Ruby's gem directory. Install into the project instead:
```bash
bundle config set --local path vendor/bundle
bundle install
```
For the long term, use a Ruby version manager such as rbenv. Do not run `bundle` or `gem` with `sudo`.
### Gemfile.lock shows old versions
Update one gem with `bundle update sinatra`, or all gems with `bundle update`. Deleting `Gemfile.lock` re-resolves every gem, so do it only as a last resort and after the learner agrees.
### "cannot load such file -- sinatra"
The gems are not installed, or the app was run without Bundler. Run `bundle install`, then `bundle exec ruby app.rb`.
### "Sinatra could not start"
`rackup` or a server gem is missing. Run `bundle add rackup puma`.
### Network or download errors
1. Check that https://rubygems.org opens in a browser.
2. Behind a proxy, set the proxy environment variables:
   ```bash
   export HTTPS_PROXY=http://proxy.company.com:port        # macOS/Linux
   $env:HTTPS_PROXY = "http://proxy.company.com:port"      # Windows PowerShell
   ```
   `HTTP_PROXY` covers plain HTTP sources. An `:http_proxy:` entry in `~/.gemrc` also works.
3. Try a different network.
4. `bundle install --local` uses gems already on the machine.
### Old Ruby version
An installed Ruby older than 3.3 needs replacing.
- **Windows:** run the current installer from rubyinstaller.org.
- **macOS:** `brew install ruby`, or rbenv below.
- **Linux:** use rbenv.
To install rbenv on macOS, run `brew install rbenv ruby-build`. On Linux, use git, because the rbenv packaged by Debian and Ubuntu is out of date:
```bash
git clone https://github.com/rbenv/rbenv.git ~/.rbenv
~/.rbenv/bin/rbenv init
# open a new terminal, then:
git clone https://github.com/rbenv/ruby-build.git "$(rbenv root)"/plugins/ruby-build
```
Ruby is compiled from source, so first install the packages listed under [ruby-build's suggested build environment](https://github.com/rbenv/ruby-build/wiki#suggested-build-environment). Then, after `rbenv init` and a new terminal:
```bash
rbenv install 4.0.10
rbenv global 4.0.10
ruby --version
```
## If Something Still Fails
Collect the step that failed, the exact error message and the output of `ruby --version`, `bundle --version`, `bundle list` and `pwd` (`cd` on Windows).
