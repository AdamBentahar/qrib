class User
  include Mongoid::Document
  include Mongoid::Timestamps
  include ActiveModel::SecurePassword

  PASSWORD_MIN_LENGTH = 8

  field :email, type: String
  field :name, type: String
  field :password_digest, type: String

  has_many :sessions, dependent: :delete_all

  index({ email: 1 }, { unique: true })

  has_secure_password reset_token: false

  validates :email, presence: true,
                    uniqueness: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP, allow_blank: true }
  validates :password, length: { minimum: PASSWORD_MIN_LENGTH }, allow_blank: true
  validates :name, length: { maximum: 40 }

  # Returns the user when the credentials match, nil otherwise. A digest is computed even when
  # the email is unknown, so response time does not reveal which addresses have an account.
  def self.authenticate(email:, password:)
    user = where(email: normalize_email(email)).first

    if user
      user.authenticate(password) || nil
    else
      new(password: password)
      nil
    end
  end

  def self.normalize_email(email)
    email.to_s.strip.downcase
  end

  def email=(value)
    super(self.class.normalize_email(value))
  end

  def name=(value)
    super(value.to_s.squish.presence)
  end

  # Sign up only asks for an email and a password. The email is never shown to other people,
  # so users without a name get a neutral, stable one.
  def public_name
    name || "Neighbour #{id.to_s.last(4)}"
  end
end
