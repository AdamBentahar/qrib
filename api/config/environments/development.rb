Rails.application.configure do
  config.enable_reloading = true
  config.eager_load = false
  config.consider_all_requests_local = true
  config.server_timing = true

  # Rate limiting counts requests in the cache store.
  config.cache_store = :memory_store

  config.active_support.deprecation = :log
  config.action_controller.raise_on_missing_callback_actions = true
end
