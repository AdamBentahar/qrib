require "rails_helper"

RSpec.describe "Favorites" do
  let(:user) { create(:user) }

  before { sign_in user }

  def like(question)
    put "/api/v1/questions/#{question.id}/like"
  end

  it "likes a question, however many times it is asked to" do
    question = create(:question)

    2.times { like(question) }

    expect(response).to have_http_status(:ok)
    expect(json["like"]).to eq("liked" => true, "likes_count" => 1)
  end

  it "removes a like, however many times it is asked to" do
    question = create(:question)
    like(question)

    2.times { delete "/api/v1/questions/#{question.id}/like" }

    expect(json["like"]).to eq("liked" => false, "likes_count" => 0)
  end

  it "lists liked questions, most recently liked first" do
    first, second, = create_list(:question, 3)
    [ second, first ].each { |question| like(question) }
    Like.add(user: create(:user), question: second)

    get "/api/v1/favorites", params: Places::RABAT_VILLE_STATION.as_json

    expect(json["questions"].pluck("id")).to eq([ first, second ].map { |question| question.id.to_s })
    expect(json["questions"]).to all(include("liked" => true, "distance_m" => be_within(50).of(1_465)))
    expect(json["meta"]).to eq("next_before" => nil)
  end

  it "does not skip a question when another one is removed between two pages" do
    questions = create_list(:question, 4)
    questions.each { |question| like(question) }

    get "/api/v1/favorites", params: { per_page: 2 }
    expect(json["questions"].pluck("id")).to eq(questions.last(2).reverse.map { |question| question.id.to_s })
    cursor = json["meta"]["next_before"]

    delete "/api/v1/questions/#{questions.last.id}/like"
    get "/api/v1/favorites", params: { per_page: 2, before: cursor }

    expect(json["questions"].pluck("id")).to eq(questions.first(2).reverse.map { |question| question.id.to_s })
  end

  it "answers 404 when liking an unknown question" do
    put "/api/v1/questions/unknown/like"

    expect(response).to have_http_status(:not_found)
  end
end
