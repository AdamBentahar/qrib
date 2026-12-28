require "rails_helper"

RSpec.describe "Registration" do
  def sign_up(**attributes)
    post "/api/v1/registration", params: { user: attributes }, as: :json
  end

  it "creates an account and signs the user in" do
    sign_up(email: "Amine@example.com", password: "correct horse")

    expect(response).to have_http_status(:created)
    expect(json["user"]).to include("email" => "amine@example.com")

    get "/api/v1/session"
    expect(json["user"]).to include("email" => "amine@example.com")
  end

  it "never returns the password digest" do
    sign_up(email: "amine@example.com", password: "correct horse")

    expect(json["user"].keys).to contain_exactly("id", "email", "name", "portrait")
  end

  it "keeps the portrait they chose, or picks one" do
    sign_up(email: "amine@example.com", password: "correct horse", portrait: 41)
    expect(json["user"]["portrait"]).to eq(41)

    sign_up(email: "sara@example.com", password: "correct horse")
    expect(json["user"]["portrait"]).to be_in(0...User::PORTRAITS)
  end

  it "rejects a portrait that does not exist" do
    sign_up(email: "amine@example.com", password: "correct horse", portrait: 48)

    expect(json["error"]["details"].keys).to eq([ "portrait" ])
  end

  it "explains which fields are invalid" do
    sign_up(email: "amine", password: "short")

    expect(response).to have_http_status(:unprocessable_content)
    expect(json["error"]["code"]).to eq("invalid")
    expect(json["error"]["details"]).to eq(
      "email" => [ "Email is invalid" ],
      "password" => [ "Password is too short (minimum is 8 characters)" ]
    )
  end

  it "rejects a request without a user" do
    post "/api/v1/registration", params: {}, as: :json

    expect(response).to have_http_status(:bad_request)
    expect(json["error"]["code"]).to eq("bad_request")
  end

  it "rejects malformed JSON" do
    post "/api/v1/registration", params: "{", headers: { "CONTENT_TYPE" => "application/json" }

    expect(response).to have_http_status(:bad_request)
    expect(json["error"]["code"]).to eq("bad_request")
  end

  it "answers with a conflict when a simultaneous sign up took the email" do
    create(:user, email: "amine@example.com")
    allow_any_instance_of(Mongoid::Validatable::UniquenessValidator).to receive(:validate_each)

    sign_up(email: "amine@example.com", password: "correct horse")

    expect(response).to have_http_status(:conflict)
  end
end
