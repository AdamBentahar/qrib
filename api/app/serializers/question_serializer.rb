# A question as seen from one position.
class QuestionSerializer
  def initialize(question, position:)
    @question = question
    @position = position
  end

  def as_json(*)
    {
      id: @question.id.to_s,
      title: @question.title,
      content: @question.content,
      place_name: @question.place_name,
      location: @question.location.as_json,
      distance_m: distance_m,
      author: AuthorSerializer.new(@question.author).as_json,
      created_at: @question.created_at.iso8601
    }
  end

  private

  def distance_m
    @question.location.distance_to(@position).round if @position
  end
end
