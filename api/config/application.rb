require_relative "boot"

require "rails"
require "active_model/railtie"
require "action_controller/railtie"

Bundler.require(*Rails.groups)

module Qrib
  class Application < Rails::Application
    config.load_defaults 8.1
    config.autoload_lib(ignore: %w[assets tasks])
    config.api_only = true

    # The session lives in a signed, HttpOnly cookie, so the API-only stack needs cookies back.
    config.middleware.use ActionDispatch::Cookies

    # Domain settings, see config/qrib.yml.
    config.x.qrib = config_for(:qrib)

    config.generators do |generate|
      generate.test_framework :rspec, view_specs: false, routing_specs: false
    end
  end
end
