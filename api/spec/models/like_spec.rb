require "rails_helper"

RSpec.describe Like do
  let(:user) { create(:user) }
  let(:question) { create(:question) }

  it "counts a like once, even when requests race each other" do
    Array.new(8) { Thread.new { described_class.add(user: user, question: Question.find(question.id)) } }.each(&:join)

    expect(described_class.count).to eq(1)
    expect(question.reload.likes_count).to eq(1)
  end

  it "keeps the counter in step with the likes" do
    2.times { described_class.add(user: user, question: question) }
    described_class.add(user: create(:user), question: question)
    expect(question.reload.likes_count).to eq(2)

    2.times { described_class.remove(user: user, question: question) }
    expect(question.reload.likes_count).to eq(1)
  end
end
