module Api
  module V1
    class FavoritesController < ApplicationController
      include Pagination
      include ViewerPosition

      def index
        page = FavoriteQuestions.new(user: current_user).page(before: params[:before], per_page: per_page)

        render json: {
          questions: QuestionSerializer.collection(page.records, viewer: current_user, position: viewer_position),
          meta: { next_before: page.following }
        }
      end
    end
  end
end
