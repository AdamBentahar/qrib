Rails.application.configure do
  config.enable_reloading = false
  config.eager_load = ENV["CI"].present?
  config.consider_all_requests_local = true

  # Rate limiting counts requests in the cache store. The end-to-end tests sign many people up
  # from one address, so they turn it off with CACHE_STORE=null_store.
  config.cache_store = ENV.fetch("CACHE_STORE", "memory_store").to_sym

  config.action_dispatch.show_exceptions = :rescuable
  config.active_support.deprecation = :stderr
  config.action_controller.raise_on_missing_callback_actions = true
end
