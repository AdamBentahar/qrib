module Api
  module V1
    class RegistrationsController < ApplicationController
      allow_unauthenticated_access
      rate_limit to: 10, within: 3.minutes, with: :render_too_many_requests

      def create
        user = User.create!(user_params)
        start_session_for(user)

        render json: { user: UserSerializer.new(user) }, status: :created
      end

      private

      def user_params
        params.expect(user: [ :email, :password, :name, :portrait ])
      end
    end
  end
end
