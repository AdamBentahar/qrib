module RequestHelpers
  def json
    response.parsed_body
  end

  def sign_in(user)
    post "/api/v1/session", params: { user: { email: user.email, password: user.password } }, as: :json
  end
end
