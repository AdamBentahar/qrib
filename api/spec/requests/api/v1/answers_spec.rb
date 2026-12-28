require "rails_helper"

RSpec.describe "Answers" do
  let(:user) { create(:user) }
  let(:question) { create(:question, location: Places::HASSAN_TOWER) }

  before { sign_in user }

  def answer(position:, content: "Behind the station, open until 8 pm.")
    post "/api/v1/questions/#{question.id}/answers",
         params: { answer: { content: content, location: position&.as_json }.compact }, as: :json
  end

  describe "POST /api/v1/questions/:question_id/answers" do
    it "posts an answer from nearby, with a rounded distance" do
      answer(position: Places::RABAT_VILLE_STATION)

      expect(response).to have_http_status(:created)
      expect(json["answer"]).to include(
        "content" => "Behind the station, open until 8 pm.",
        "distance_m" => 1_500,
        "author" => { "id" => user.id.to_s, "name" => user.name, "portrait" => user.portrait }
      )
      expect(question.reload.answers_count).to eq(1)
    end

    it "does not store or return where the author was" do
      answer(position: Places::RABAT_VILLE_STATION)

      expect(Answer.collection.find.first.keys).to contain_exactly(
        "_id", "content", "distance_m", "author_id", "question_id", "created_at", "updated_at"
      )
    end

    it "refuses an answer from another city" do
      answer(position: Places::CASA_PORT_STATION)

      expect(response).to have_http_status(:forbidden)
      expect(json["error"]).to include(
        "code" => "too_far",
        "message" => "Only people close to this place can answer."
      )
      expect(Answer.count).to eq(0)
    end

    it "refuses an answer without a position" do
      answer(position: nil)

      expect(response).to have_http_status(:forbidden)
      expect(json["error"]["code"]).to eq("location_required")
    end

    it "refuses an empty answer" do
      answer(position: Places::HASSAN_TOWER, content: "  ")

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["error"]["details"]).to eq("content" => [ "Content can't be blank" ])
      expect(question.reload.answers_count).to eq(0)
    end
  end

  describe "GET /api/v1/questions/:question_id/answers" do
    it "lists the answers in the order they were given" do
      create(:answer, question: question, content: "Second", created_at: 1.minute.ago)
      create(:answer, question: question, content: "First", created_at: 1.hour.ago)
      create(:answer, content: "About another question")

      get "/api/v1/questions/#{question.id}/answers"

      expect(json["answers"].pluck("content")).to eq([ "First", "Second" ])
    end
  end
end
