# One page of records, and whether another one follows.
class Page
  attr_reader :records, :number

  def initialize(records:, number:, more:)
    @records = records
    @number = number
    @more = more
  end

  def next_number
    number + 1 if @more
  end
end
