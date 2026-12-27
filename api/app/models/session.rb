# A signed-in browser. Its id travels in a signed cookie, and deleting the document signs it out.
class Session
  include Mongoid::Document
  include Mongoid::Timestamps::Created

  LIFETIME = 30.days

  field :expires_at, type: Time, default: -> { LIFETIME.from_now }

  belongs_to :user

  index({ user_id: 1 })
  # MongoDB removes a session on its own once `expires_at` has passed.
  index({ expires_at: 1 }, { expire_after_seconds: 0 })

  scope :active, -> { where(:expires_at.gt => Time.current) }
end
