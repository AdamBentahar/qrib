# Run using bin/ci

CI.run do
  step "Setup", "bin/setup --skip-server"
  step "Style", "bin/rubocop"
  step "Security", "bin/brakeman --quiet --no-pager --exit-on-warn --exit-on-error"
  step "Specs", "bundle exec rspec"
end
