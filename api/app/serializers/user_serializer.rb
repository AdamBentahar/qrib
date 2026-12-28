# The signed-in user's own account. Other people only ever see AuthorSerializer.
class UserSerializer
  def initialize(user)
    @user = user
  end

  def as_json(*)
    {
      id: @user.id.to_s,
      email: @user.email,
      name: @user.public_name,
      portrait: @user.portrait
    }
  end
end
