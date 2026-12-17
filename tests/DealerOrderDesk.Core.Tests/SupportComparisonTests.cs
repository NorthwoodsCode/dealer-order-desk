using DealerOrderDesk.Core;
using DealerOrderDesk.Simulation;
using Xunit;

namespace DealerOrderDesk.Core.Tests;

public class SupportComparisonTests
{
    [Fact]
    public void ComparisonUsesUnroundedRatesNearestRankAndScopedFeedback()
    {
        var report = DemoComposition.CreateSession().Insights.GetReport("example","tracking");
        var c = Assert.IsType<SupportComparison>(report.Comparison);
        Assert.Equal(new SupportGroup(60,12,0,0,12,20,35),c.Partial);
        Assert.Equal(new SupportGroup(140,6,0,3,3,600d/140,75),c.Other);
        Assert.Equal(4.67,c.RateRatio!.Value,2);
        Assert.Equal(40,c.EligibleViews);
        Assert.Equal((32,32,8,7),(c.Responses,c.FreshPartial,c.FreshPartialNegative,c.WithReason));
        Assert.Equal(3,c.Reasons.Single(r=>r.Code=="ship-date").Count);
        var empty = SupportComparison.Calculate(report with { Feedback=[], Orders=[] });
        Assert.Null(empty.Partial.PerHundred);
        Assert.Null(empty.RateRatio);
        Assert.Equal(0,empty.Responses);
        Assert.Empty(empty.Reasons);
        Assert.Equal(18,empty.Unmatched);
    }

    [Fact]
    public void DistinctContactsRespectEligibilityAndCutoff()
    {
        var report = DemoComposition.CreateSession().Insights.GetReport("example");
        var t=report.Tickets[0];
        var c=SupportComparison.Calculate(report with {Tickets=[t,t,t with {Id="repeat",ResolvedAt=report.To},
            t with {Id="unknown",OrderId="outside"},t with {Id="later",OpenedAt=report.To}]});
        Assert.Equal((2,1,1,1),(c.Partial.Contacts,c.Partial.RepeatContacts,c.Partial.Open,c.Unmatched));
        Assert.Null(c.RateRatio);
        Assert.Null(c.Other.MedianMinutes);
    }

    [Fact]
    public async Task ReasonIsOptionalValidatedAndReplacedByLatestAnswer()
    {
        var d=DemoComposition.CreateSession();
        var check=await d.Desk.GetOrderAsync("DEMO-1042");
        var id=check.ObservationId!;
        Assert.True(d.Insights.RecordUi(check.RunId,"result",id,21,false));
        bool Answer(bool yes,string reason,long? revision=null) =>
            d.Insights.RecordUi(check.RunId,"feedback",id,0,yes,reason,revision??check.Revision);
        Assert.False(Answer(false,"stock",check.Revision+1));
        Assert.Throws<ArgumentException>(()=>Answer(false,"raw text"));
        Assert.Throws<ArgumentException>(()=>Answer(true,"warranty"));
        Assert.True(Answer(false,""));
        Assert.True(Answer(false,"stock"));
        Assert.True(Answer(false,"ship-date"));
        Assert.Equal("ship-date",Assert.Single(d.Insights.GetReport().Feedback).Reason);
        Assert.True(Answer(true,""));
        Assert.Empty(d.Insights.GetReport().Comparison!.Reasons);
        Assert.Equal("",Assert.Single(d.Insights.GetReport().Feedback).Reason);
    }
}
