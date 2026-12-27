class AnswerSerializer
  def initialize(answer)
    @answer = answer
  end

  def as_json(*)
    {
      id: @answer.id.to_s,
      content: @answer.content,
      distance_m: @answer.distance_m,
      author: AuthorSerializer.new(@answer.author).as_json,
      created_at: @answer.created_at.iso8601
    }
  end
end
