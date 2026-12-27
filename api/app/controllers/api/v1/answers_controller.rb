module Api
  module V1
    class AnswersController < ApplicationController
      before_action :set_question

      def index
        answers = @question.answers.includes(:author).order_by(created_at: :asc, id: :asc)

        render json: { answers: answers.map { |answer| AnswerSerializer.new(answer) } }
      end

      def create
        policy = AnswerPolicy.new(user: current_user, question: @question, position: position)
        return render_refusal(policy) unless policy.allowed?

        answer = @question.answers.create!(
          content: answer_params[:content],
          distance_m: Answer.round_distance(@question.location.distance_to(position)),
          author: current_user
        )
        render json: { answer: AnswerSerializer.new(answer) }, status: :created
      end

      private

      def set_question
        @question = Question.find(params[:question_id])
      end

      def answer_params
        params.expect(answer: [ :content, location: [ :latitude, :longitude ] ])
      end

      def position
        @position ||= GeoPoint.build(**answer_params[:location].to_h.symbolize_keys)
      end

      def render_refusal(policy)
        render_error status: :forbidden, code: policy.refusal, message: policy.message
      end
    end
  end
end
