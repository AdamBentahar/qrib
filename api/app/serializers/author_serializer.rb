# What other people see of a user. Their email stays private.
class AuthorSerializer
  def initialize(user)
    @user = user
  end

  def as_json(*)
    { id: @user.id.to_s, name: @user.public_name, portrait: @user.portrait }
  end
end
