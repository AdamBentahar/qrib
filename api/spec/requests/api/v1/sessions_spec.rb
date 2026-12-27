require "rails_helper"

RSpec.describe "Session" do
  let!(:user) { create(:user) }

  describe "POST /api/v1/session" do
    it "signs the user in with a cookie that scripts cannot read" do
      sign_in user

      expect(response).to have_http_status(:created)
      expect(json["user"]["id"]).to eq(user.id.to_s)
      expect(response.headers["set-cookie"]).to match(/httponly/i).and match(/samesite=strict/i)
    end

    it "gives the same error for a wrong password and an unknown email" do
      post "/api/v1/session", params: { user: { email: user.email, password: "wrong horse" } }, as: :json
      wrong_password = [ response.status, json ]

      post "/api/v1/session", params: { user: { email: "nobody@example.com", password: "wrong horse" } }, as: :json

      expect([ response.status, json ]).to eq(wrong_password)
      expect(response).to have_http_status(:unauthorized)
    end

    it "slows down someone who keeps guessing" do
      statuses = Array.new(11) do
        post "/api/v1/session", params: { user: { email: user.email, password: "wrong horse" } }, as: :json
        response.status
      end

      expect(statuses).to eq([ 401 ] * 10 + [ 429 ])
      expect(json["error"]["code"]).to eq("too_many_requests")
    end

    it "does not let a query operator stand in for a value" do
      post "/api/v1/session", params: { user: { email: { "$ne" => "" }, password: user.password } }, as: :json

      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "GET /api/v1/session" do
    it "returns a null user to visitors" do
      get "/api/v1/session"

      expect(response).to have_http_status(:ok)
      expect(json).to eq("user" => nil)
    end

    it "ignores an expired session" do
      sign_in user

      travel_to(Session::LIFETIME.from_now + 1.minute) { get "/api/v1/session" }

      expect(json).to eq("user" => nil)
    end
  end

  describe "DELETE /api/v1/session" do
    it "signs the user out and forgets the session" do
      sign_in user

      expect { delete "/api/v1/session" }.to change(Session, :count).from(1).to(0)
      expect(response).to have_http_status(:no_content)
    end
  end
end
