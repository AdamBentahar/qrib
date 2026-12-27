module Api
  module V1
    # What the web app needs to know about how this server is configured.
    class SettingsController < ApplicationController
      allow_unauthenticated_access

      def show
        render json: {
          settings: {
            answer_radius_km: Rails.configuration.x.qrib.answer_radius_km,
            google_maps_api_key: Rails.configuration.x.qrib.google_maps_api_key.presence
          }
        }
      end
    end
  end
end
