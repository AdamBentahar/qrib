module Api
  module V1
    class SessionsController < ApplicationController
      allow_unauthenticated_access
      rate_limit to: 10, within: 3.minutes, only: :create, with: :render_too_many_requests

      # Answers 200 with a null user for visitors: being signed out is a state, not an error.
      def show
        render json: { user: current_user && UserSerializer.new(current_user) }
      end

      def create
        user = User.authenticate(**credentials)

        if user
          start_session_for(user)
          render json: { user: UserSerializer.new(user) }, status: :created
        else
          render_error status: :unauthorized,
                       code: "invalid_credentials",
                       message: "Email or password is incorrect."
        end
      end

      def destroy
        end_session
        head :no_content
      end

      private

      def credentials
        params.expect(user: [ :email, :password ]).to_h.symbolize_keys.reverse_merge(email: "", password: "")
      end
    end
  end
end
