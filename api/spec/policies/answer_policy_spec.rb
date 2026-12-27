require "rails_helper"

RSpec.describe AnswerPolicy do
  let(:question) { create(:question, location: Places::HASSAN_TOWER) }
  let(:neighbour) { create(:user) }

  def refusal(user: neighbour, position: Places::RABAT_VILLE_STATION)
    described_class.new(user: user, question: question, position: position).refusal
  end

  it "lets someone nearby answer" do
    expect(refusal).to be_nil
  end

  it "refuses someone in another city" do
    expect(refusal(position: Places::CASA_PORT_STATION)).to eq(:too_far)
  end

  it "refuses someone whose position is unknown" do
    expect(refusal(position: nil)).to eq(:location_required)
  end

  it "refuses the author of the question" do
    expect(refusal(user: question.author)).to eq(:own_question)
  end

  it "has a message for every refusal" do
    policy = described_class.new(user: neighbour, question: question, position: nil)

    expect(policy.message).to eq("Share your location to answer this question.")
  end
end
