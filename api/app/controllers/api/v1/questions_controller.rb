module Api
  module V1
    class QuestionsController < ApplicationController
      include Pagination
      include ViewerPosition

      before_action :require_viewer_position, only: :index

      def index
        page = NearbyQuestions.new(position: viewer_position, radius_km: radius_km)
                              .page(page_number, per_page: per_page)

        render json: {
          questions: QuestionSerializer.collection(page.records, viewer: current_user, position: viewer_position),
          meta: { next_page: page.following }
        }
      end

      def show
        render json: { question: serialize(Question.find(params[:id])) }
      end

      def create
        question = Question.create!(
          **question_params.slice(:title, :content, :place_name),
          location: GeoPoint.build(**coordinates),
          author: current_user
        )

        render json: { question: serialize(question) }, status: :created
      end

      private

      def question_params
        params.expect(question: [ :title, :content, :place_name, location: [ :latitude, :longitude ] ])
      end

      def coordinates
        question_params[:location].to_h.symbolize_keys
      end

      # No radius means no limit: every question, still sorted by distance.
      def radius_km
        radius = Float(params[:radius_km], exception: false)
        radius if radius&.positive?
      end

      def serialize(question)
        QuestionSerializer.single(question, viewer: current_user, position: viewer_position)
      end
    end
  end
end
