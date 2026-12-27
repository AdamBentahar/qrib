# "Get answers from other users close by": decides who may answer a question, and says why not.
class AnswerPolicy
  MESSAGES = {
    own_question: "This is your question. Answers come from other people nearby.",
    location_required: "Share your location to answer this question.",
    too_far: "Only people close to this place can answer."
  }.freeze

  def self.radius_m
    Rails.configuration.x.qrib.answer_radius_km * 1_000
  end

  def initialize(user:, question:, position:)
    @user = user
    @question = question
    @position = position
  end

  def allowed?
    refusal.nil?
  end

  # The reason the user cannot answer, or nil when they can.
  def refusal
    return :own_question if @question.author_id == @user.id
    return :location_required if @position.nil?

    :too_far if @question.location.distance_to(@position) > self.class.radius_m
  end

  def message
    MESSAGES[refusal]
  end
end
