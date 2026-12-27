# A question someone liked, which is what their list of favorites is made of.
class Like
  include Mongoid::Document
  include Mongoid::Timestamps::Created

  belongs_to :user
  belongs_to :question

  index({ user_id: 1, question_id: 1 }, { unique: true })
  index({ user_id: 1, created_at: -1 })
  index({ question_id: 1 })

  class << self
    # Both operations can be repeated safely: the counter only moves when a like really
    # appears or disappears, even if the same request arrives twice at the same time.
    def add(user:, question:)
      result = where(user_id: user.id, question_id: question.id)
               .find_one_and_update({ "$setOnInsert" => { created_at: Time.current } }, upsert: true)
      question.inc(likes_count: 1) if result.nil?
    rescue Mongo::Error::OperationFailure => error
      raise unless error.code == MongoErrorCodes::DUPLICATE_KEY
    end

    def remove(user:, question:)
      removed = where(user_id: user.id, question_id: question.id).delete_all
      question.inc(likes_count: -1) if removed.positive?
    end
  end
end
