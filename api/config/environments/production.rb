Rails.application.configure do
  config.enable_reloading = false
  config.eager_load = true
  config.consider_all_requests_local = false

  # Rate limiting counts requests in the cache store. The memory store is enough for a
  # single Puma process; use a shared store (Redis, Memcached) before running several.
  config.cache_store = :memory_store

  # TLS and its redirects belong to the reverse proxy, which says so in X-Forwarded-Proto. The
  # session cookie is Secure whenever the request came over HTTPS.

  config.log_tags = [ :request_id ]
  config.logger = ActiveSupport::TaggedLogging.logger($stdout)
  config.log_level = ENV.fetch("RAILS_LOG_LEVEL", "info")
  config.silence_healthcheck_path = "/up"

  config.active_support.report_deprecations = false
  config.i18n.fallbacks = true
end
