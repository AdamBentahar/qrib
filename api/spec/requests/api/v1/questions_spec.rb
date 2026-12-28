require "rails_helper"

RSpec.describe "Questions" do
  let(:user) { create(:user) }

  it "is for signed-in users only" do
    get "/api/v1/questions", params: Places::HASSAN_TOWER.as_json

    expect(response).to have_http_status(:unauthorized)
    expect(json["error"]["code"]).to eq("unauthenticated")
  end

  describe "GET /api/v1/questions" do
    before { sign_in user }

    def list(position: Places::HASSAN_TOWER, **params)
      get "/api/v1/questions", params: { **position.as_json, **params }
    end

    context "with questions in several places" do
      before do
        create(:question, title: "Casablanca", location: Places::CASA_PORT_STATION)
        create(:question, title: "Hassan Tower", location: Places::HASSAN_TOWER)
        create(:question, title: "Salé", location: Places::SALE_MEDINA)
        create(:question, title: "Station", location: Places::RABAT_VILLE_STATION)
      end

      it "sorts by distance, closest first" do
        list

        expect(json["questions"].pluck("title")).to eq([ "Hassan Tower", "Station", "Salé", "Casablanca" ])
        expect(json["questions"].pluck("distance_m")).to match(
          [ 0, be_within(50).of(1_465), be_within(50).of(1_660), be_within(1_000).of(87_000) ]
        )
      end

      it "sorts from wherever the user is" do
        list(position: Places::CASA_PORT_STATION)

        expect(json["questions"].first["title"]).to eq("Casablanca")
      end

      it "can leave out what is too far" do
        list(radius_km: 1.6)

        expect(json["questions"].pluck("title")).to eq([ "Hassan Tower", "Station" ])
      end

      it "returns one page at a time" do
        list(per_page: 3)
        expect(json["questions"].size).to eq(3)
        expect(json["meta"]).to eq("next_page" => 2)

        list(per_page: 3, page: 2)
        expect(json["questions"].pluck("title")).to eq([ "Casablanca" ])
        expect(json["meta"]).to eq("next_page" => nil)
      end
    end

    it "comes with the three newest answers, newest first" do
      question = create(:question, location: Places::HASSAN_TOWER)
      [ "First", "Second", "Third", "Fourth" ].each.with_index do |content, index|
        create(:answer, question: question, content: content, created_at: (10 - index).minutes.ago)
      end
      create(:question, title: "Quiet", location: Places::SALE_MEDINA)

      list

      answered, quiet = json["questions"]
      expect(answered["answers_count"]).to eq(4)
      expect(answered["latest_answers"].pluck("content")).to eq([ "Fourth", "Third", "Second" ])
      expect(quiet["latest_answers"]).to eq([])
    end

    it "falls back to the defaults when a parameter makes no sense" do
      question = create(:question)

      [ { page: "abc" }, { page: [ 1 ] }, { page: -3 }, { per_page: { a: 1 } }, { radius_km: [ 5 ] } ].each do |params|
        list(**params)

        expect(response).to have_http_status(:ok)
        expect(json["questions"].pluck("id")).to eq([ question.id.to_s ])
      end
    end

    it "tells which questions the user likes" do
      liked = create(:question)
      create(:question)
      Like.add(user: user, question: liked)

      list

      expect(json["questions"].select { |question| question["liked"] }.pluck("id")).to eq([ liked.id.to_s ])
    end

    it "keeps positions out of the logs" do
      get "/api/v1/questions", params: Places::HASSAN_TOWER.as_json

      expect(request.filtered_path).not_to include("34.0241")
      expect(request.filtered_parameters.to_s).not_to include("34.0241")
    end

    it "never exposes the email of an author" do
      create(:question, author: create(:user, name: nil, email: "private@example.com"))

      list

      expect(response.body).not_to include("private")
    end

    it "asks for a position when it is missing or invalid" do
      get "/api/v1/questions", params: { latitude: 120, longitude: 0 }

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["error"]["code"]).to eq("location_required")
    end
  end

  describe "GET /api/v1/questions/:id" do
    before { sign_in user }

    let(:question) { create(:question, location: Places::HASSAN_TOWER) }

    it "tells someone nearby that they can answer" do
      get "/api/v1/questions/#{question.id}", params: Places::RABAT_VILLE_STATION.as_json

      expect(json["question"]).to include("title" => question.title, "distance_m" => be_within(50).of(1_465))
      expect(json["question"]["answering"]).to include("allowed" => true, "reason" => nil)
    end

    it "tells someone far away why they cannot answer" do
      get "/api/v1/questions/#{question.id}", params: Places::CASA_PORT_STATION.as_json

      expect(json["question"]["answering"]).to include("allowed" => false, "reason" => "too_far")
    end

    it "works without a position" do
      get "/api/v1/questions/#{question.id}"

      expect(json["question"]["distance_m"]).to be_nil
      expect(json["question"]["answering"]).to include("reason" => "location_required")
    end

    it "answers 404 for an unknown question" do
      get "/api/v1/questions/unknown"

      expect(response).to have_http_status(:not_found)
      expect(json["error"]["code"]).to eq("not_found")
    end
  end

  describe "POST /api/v1/questions" do
    before { sign_in user }

    let(:attributes) do
      {
        title: "Where can I buy a SIM card?",
        content: "Just arrived, looking for something open on Sunday.",
        place_name: "Rabat Ville station",
        location: Places::RABAT_VILLE_STATION.as_json
      }
    end

    it "posts a question at a location" do
      post "/api/v1/questions", params: { question: attributes }, as: :json

      expect(response).to have_http_status(:created)
      expect(json["question"]).to include(
        "title" => "Where can I buy a SIM card?",
        "place_name" => "Rabat Ville station",
        "location" => { "latitude" => 34.0163, "longitude" => -6.8357 },
        "author" => { "id" => user.id.to_s, "name" => user.name, "portrait" => user.portrait }
      )
    end

    it "ignores attributes that are not the user's to set" do
      post "/api/v1/questions",
           params: { question: attributes.merge(likes_count: 99, author_id: create(:user).id.to_s) }, as: :json

      expect(json["question"]).to include("likes_count" => 0, "author" => include("id" => user.id.to_s))
    end

    [ nil, "here", {}, { latitude: 34 }, { latitude: "north", longitude: 0 } ].each do |location|
      it "rejects #{location.inspect} as a location" do
        post "/api/v1/questions", params: { question: attributes.merge(location: location) }, as: :json

        expect(response).to have_http_status(:unprocessable_content)
        expect(json["error"]["details"].keys).to eq([ "location" ])
      end
    end

    it "explains what is missing" do
      post "/api/v1/questions", params: { question: { title: "", location: { latitude: 200, longitude: 0 } } }, as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["error"]["details"]).to eq(
        "title" => [ "Title can't be blank" ],
        "content" => [ "Content can't be blank" ],
        "location" => [ "Location must be a valid latitude and longitude" ]
      )
    end
  end
end
