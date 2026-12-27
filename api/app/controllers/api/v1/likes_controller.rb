module Api
  module V1
    class LikesController < ApplicationController
      before_action :set_question

      def update
        Like.add(user: current_user, question: @question)
        render_like(liked: true)
      end

      def destroy
        Like.remove(user: current_user, question: @question)
        render_like(liked: false)
      end

      private

      def set_question
        @question = Question.find(params[:question_id])
      end

      def render_like(liked:)
        render json: { like: { liked: liked, likes_count: @question.reload.likes_count } }
      end
    end
  end
end
