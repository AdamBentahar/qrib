module Api
  module V1
    class FavoritesController < ApplicationController
      include Pagination
      include ViewerPosition

      def index
        page = paginate(FavoriteQuestions.new(user: current_user))

        render json: {
          questions: QuestionSerializer.collection(page.records, viewer: current_user, position: viewer_position),
          meta: page_meta(page)
        }
      end
    end
  end
end
